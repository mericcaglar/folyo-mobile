package app.folyosticker.video

import android.content.Context
import android.graphics.Bitmap
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.media.MediaMuxer
import android.net.Uri
import android.os.Build
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.common.MlKitException
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.io.FileOutputStream
import java.nio.ByteBuffer
import java.util.UUID
import java.util.concurrent.ExecutionException
import kotlin.math.max
import kotlin.math.roundToInt

class FrameOptions : Record {
  @Field val start: Double = 0.0
  @Field val duration: Double = 4.0
  @Field val count: Int = 1
  @Field val maxSide: Double = 512.0
  @Field val cut: Boolean = false
}

internal class VideoException(code: String, message: String, cause: Throwable? = null) :
  CodedException(code, message, cause)

class VideoToolsModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val segmenter by lazy {
    SubjectSegmentation.getClient(SubjectSegmenterOptions.Builder().enableForegroundConfidenceMask().build())
  }

  override fun definition() = ModuleDefinition {
    Name("VideoTools")

    AsyncFunction("extractFrames") { uri: String, options: FrameOptions -> extractFrames(Uri.parse(uri), options) }
    AsyncFunction("extractAudio") { uri: String, start: Double, duration: Double ->
      extractAudio(Uri.parse(uri), start, duration)
    }
    AsyncFunction("encodeVideo") { frames: List<String>, frameMs: Int, seconds: Double, audio: String? ->
      if (frames.isEmpty() || frameMs <= 0) throw VideoException("ERR_VIDEO", "No frames")
      val file = temporary("clip.mp4")
      ClipEncoder(context, frames.map(Uri::parse), frameMs, seconds, audio?.let(Uri::parse)).write(file)
      Uri.fromFile(file).toString()
    }
  }

  private fun temporary(name: String) = File(context.cacheDir, "${UUID.randomUUID()}-$name")

  private fun extractFrames(uri: Uri, options: FrameOptions): Map<String, Any> {
    val retriever = MediaMetadataRetriever()
    try {
      retriever.setDataSource(context, uri)
      val step = options.duration / max(1, options.count)
      val found = arrayOfNulls<String>(max(1, options.count))
      var width = 0
      var height = 0
      for (index in found.indices) {
        val frame = frameAt(retriever, ((options.start + step * index) * 1_000_000).toLong(), options.maxSide) ?: continue
        width = frame.width
        height = frame.height
        val image = if (options.cut) cutout(frame) else frame
        if (image != null) {
          val file = temporary(if (options.cut) "frame.png" else "frame.jpg")
          val format = if (options.cut) Bitmap.CompressFormat.PNG else Bitmap.CompressFormat.JPEG
          FileOutputStream(file).use { image.compress(format, 92, it) }
          found[index] = Uri.fromFile(file).toString()
          if (image !== frame) image.recycle()
        }
        frame.recycle()
      }
      if (width == 0) throw VideoException("ERR_VIDEO", "Could not read the video")
      // Nesnenin bulunamadığı karede bir önceki görünür; baştakiler ilk bulunanı alır.
      var last = found.firstNotNullOfOrNull { it } ?: throw VideoException("ERR_NO_SUBJECT", "No subject found")
      val uris = found.map {
        last = it ?: last
        last
      }
      return mapOf("uris" to uris, "width" to width, "height" to height)
    } finally {
      retriever.release()
    }
  }

  private fun frameAt(retriever: MediaMetadataRetriever, timeUs: Long, maxSide: Double): Bitmap? {
    val option = MediaMetadataRetriever.OPTION_CLOSEST
    val side = maxSide.roundToInt()
    val frame =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) retriever.getScaledFrameAtTime(timeUs, option, side, side)
      else retriever.getFrameAtTime(timeUs, option)
    if (frame == null) return null
    val scale = maxSide / max(frame.width, frame.height)
    val sized =
      if (scale >= 1) frame
      else Bitmap.createScaledBitmap(frame, (frame.width * scale).roundToInt(), (frame.height * scale).roundToInt(), true)
    if (sized !== frame) frame.recycle()
    if (sized.config == Bitmap.Config.ARGB_8888) return sized
    return sized.copy(Bitmap.Config.ARGB_8888, false).also { sized.recycle() }
  }

  /** Nesne yoksa null döner. */
  private fun cutout(frame: Bitmap): Bitmap? {
    val mask = try {
      Tasks.await(segmenter.process(InputImage.fromBitmap(frame, 0))).foregroundConfidenceMask
    } catch (error: ExecutionException) {
      val unavailable = (error.cause as? MlKitException)?.errorCode == MlKitException.UNAVAILABLE
      throw VideoException(if (unavailable) "ERR_CUTOUT_UNAVAILABLE" else "ERR_VIDEO", error.message ?: "Cutout failed", error)
    } ?: return null
    mask.rewind()
    val pixels = IntArray(frame.width * frame.height)
    frame.getPixels(pixels, 0, frame.width, 0, 0, frame.width, frame.height)
    var covered = 0
    for (i in pixels.indices) {
      val confidence = mask.get()
      if (confidence > 0.5f) covered++
      pixels[i] = ((confidence * 255).toInt().coerceIn(0, 255) shl 24) or (pixels[i] and 0xFFFFFF)
    }
    if (covered < pixels.size / 500) return null
    return Bitmap.createBitmap(pixels, frame.width, frame.height, Bitmap.Config.ARGB_8888)
  }

  /** AAC sesi yeniden kodlamadan keser. Başka türde ses varsa null döner. */
  private fun extractAudio(uri: Uri, start: Double, duration: Double): String? {
    val extractor = MediaExtractor()
    try {
      extractor.setDataSource(context, uri, null)
      val track = extractor.audioTrack() ?: return null
      extractor.selectTrack(track)
      extractor.seekTo((start * 1_000_000).toLong(), MediaExtractor.SEEK_TO_CLOSEST_SYNC)
      val file = temporary("sound.m4a")
      val muxer = MediaMuxer(file.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
      try {
        val out = muxer.addTrack(extractor.getTrackFormat(track))
        muxer.start()
        if (extractor.copyTo(muxer, out, (duration * 1_000_000).toLong()) == 0) return null
        muxer.stop()
      } finally {
        muxer.release()
      }
      return Uri.fromFile(file).toString()
    } finally {
      extractor.release()
    }
  }
}

internal fun MediaExtractor.audioTrack(): Int? =
  (0 until trackCount).firstOrNull { getTrackFormat(it).getString(MediaFormat.KEY_MIME) == MediaFormat.MIMETYPE_AUDIO_AAC }

/** Seçili izi en çok `limitUs` kadar kopyalar, kaç örnek yazdığını döner. */
internal fun MediaExtractor.copyTo(muxer: MediaMuxer, track: Int, limitUs: Long): Int {
  val buffer = ByteBuffer.allocate(256 * 1024)
  val info = android.media.MediaCodec.BufferInfo()
  val from = sampleTime
  var written = 0
  while (sampleTime >= 0 && sampleTime - from < limitUs) {
    val size = readSampleData(buffer, 0)
    if (size < 0) break
    info.set(0, size, sampleTime - from, android.media.MediaCodec.BUFFER_FLAG_KEY_FRAME)
    muxer.writeSampleData(track, buffer, info)
    written++
    if (!advance()) break
  }
  return written
}
