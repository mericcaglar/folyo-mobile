package app.folyosticker.video

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Rect
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import java.io.File
import kotlin.math.max
import kotlin.math.roundToInt

/** Resimlerden H.264 MP4 yapar; kareler sırayla döner, ses varsa altına konur. */
internal class ClipEncoder(
  private val context: Context,
  private val frames: List<Uri>,
  private val frameMs: Int,
  private val seconds: Double,
  private val audio: Uri?,
) {
  private val info = MediaCodec.BufferInfo()
  private var videoTrack = -1
  private var written = 0

  fun write(file: File) {
    val first = read(frames[0])
    val width = first.width / 2 * 2
    val height = first.height / 2 * 2
    first.recycle()
    val total = max(1, (seconds * 1000 / frameMs).roundToInt())

    val format = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, width, height).apply {
      setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface)
      setInteger(MediaFormat.KEY_BIT_RATE, 6_000_000)
      setInteger(MediaFormat.KEY_FRAME_RATE, max(1, 1000 / frameMs))
      setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1)
    }
    val codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC)
    val muxer = MediaMuxer(file.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
    val sound = audio?.let { MediaExtractor().apply { setDataSource(context, it, null) } }
    try {
      codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      val surface = codec.createInputSurface()
      codec.start()
      for (index in 0 until total) {
        val frame = read(frames[index % frames.size])
        val canvas = surface.lockHardwareCanvas()
        canvas.drawBitmap(frame, null, Rect(0, 0, width, height), null)
        surface.unlockCanvasAndPost(canvas)
        drain(codec, muxer, sound, index + 1, false)
        frame.recycle()
      }
      codec.signalEndOfInputStream()
      drain(codec, muxer, sound, total, true)
      if (written == 0) throw VideoException("ERR_VIDEO", "Nothing was encoded")
      muxer.stop()
      surface.release()
    } finally {
      runCatching { codec.stop() }
      codec.release()
      muxer.release()
      sound?.release()
    }
  }

  private fun read(uri: Uri): Bitmap =
    context.contentResolver.openInputStream(uri)?.use(BitmapFactory::decodeStream)
      ?: throw VideoException("ERR_VIDEO", "Could not read a frame")

  /** `wanted` kare çıkana ya da kodlayıcı bekletene kadar yazar; böylece kare düşmez. */
  private fun drain(codec: MediaCodec, muxer: MediaMuxer, sound: MediaExtractor?, wanted: Int, end: Boolean) {
    var idle = 0
    while (end || written < wanted) {
      val index = codec.dequeueOutputBuffer(info, 10_000)
      if (index == MediaCodec.INFO_TRY_AGAIN_LATER) {
        if (++idle > if (end) 300 else 10) return
        continue
      }
      if (index == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
        start(muxer, codec.outputFormat, sound)
        continue
      }
      if (index < 0) continue
      idle = 0
      if (info.size > 0 && info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0) {
        // Yüzeye çizilen karenin saati duvar saatidir; videodaki yeri sırasından bulunur.
        info.presentationTimeUs = written * frameMs * 1000L
        muxer.writeSampleData(videoTrack, codec.getOutputBuffer(index)!!, info)
        written++
      }
      codec.releaseOutputBuffer(index, false)
      if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) return
    }
  }

  private fun start(muxer: MediaMuxer, format: MediaFormat, sound: MediaExtractor?) {
    videoTrack = muxer.addTrack(format)
    val track = sound?.audioTrack()
    val out = track?.let { muxer.addTrack(sound.getTrackFormat(it)) }
    muxer.start()
    if (track != null && out != null) {
      sound.selectTrack(track)
      sound.copyTo(muxer, out, (seconds * 1_000_000).toLong())
    }
  }
}
