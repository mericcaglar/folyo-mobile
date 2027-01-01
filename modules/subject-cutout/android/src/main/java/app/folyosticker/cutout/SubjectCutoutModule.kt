package app.folyosticker.cutout

import android.content.Context
import android.graphics.Bitmap
import android.net.Uri
import android.os.Handler
import android.os.Looper
import com.google.android.gms.common.moduleinstall.InstallStatusListener
import com.google.android.gms.common.moduleinstall.ModuleInstall
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest
import com.google.android.gms.common.moduleinstall.ModuleInstallStatusUpdate.InstallState
import com.google.mlkit.common.MlKitException
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream
import java.nio.FloatBuffer
import java.util.UUID
import java.util.concurrent.Executors

/** Model bu sürede inmezse kullanıcı kendi çizer. */
private const val MODEL_WAIT_MS = 45_000L

class SubjectCutoutModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val worker = Executors.newSingleThreadExecutor()

  private val segmenter by lazy {
    SubjectSegmentation.getClient(
      SubjectSegmenterOptions.Builder().enableForegroundConfidenceMask().build()
    )
  }

  override fun definition() = ModuleDefinition {
    Name("SubjectCutout")

    // ML Kit tek ön plan maskesi verir; x ve y yalnız iOS'ta nesne seçmek için kullanılır.
    AsyncFunction("createMaskAsync") { uri: String, _: Double, _: Double, promise: Promise ->
      val image = InputImage.fromFilePath(context, Uri.parse(uri))
      cut(image, promise, mayWait = true)
    }

    OnDestroy { worker.shutdown() }
  }

  private fun cut(image: InputImage, promise: Promise, mayWait: Boolean) {
    segmenter.process(image)
      .addOnSuccessListener(worker) { result ->
        try {
          val mask = result.foregroundConfidenceMask
          val bitmap = mask?.let { toAlphaBitmap(it, image.width, image.height) }
          if (bitmap == null) {
            promise.reject("ERR_NO_SUBJECT", "No subject found", null)
          } else {
            val file = File(context.cacheDir, "mask-${UUID.randomUUID()}.png")
            FileOutputStream(file).use { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }
            bitmap.recycle()
            promise.resolve(
              mapOf(
                "uri" to Uri.fromFile(file).toString(),
                "width" to image.width,
                "height" to image.height
              )
            )
          }
        } catch (error: Exception) {
          promise.reject("ERR_CUTOUT_FAILED", error.message, error)
        }
      }
      .addOnFailureListener { error ->
        val unavailable = (error as? MlKitException)?.errorCode == MlKitException.UNAVAILABLE
        if (unavailable && mayWait) {
          waitForModel { ready ->
            if (ready) cut(image, promise, mayWait = false)
            else promise.reject("ERR_CUTOUT_UNAVAILABLE", error.message, error)
          }
        } else {
          promise.reject(if (unavailable) "ERR_CUTOUT_UNAVAILABLE" else "ERR_CUTOUT_FAILED", error.message, error)
        }
      }
  }

  /** Model Play hizmetlerinden iner; ilk kesimde henüz inmemiş olabilir. `done` bir kez, ana iş parçacığında çağrılır. */
  private fun waitForModel(done: (Boolean) -> Unit) {
    val client = ModuleInstall.getClient(context)
    val main = Handler(Looper.getMainLooper())
    var finished = false
    lateinit var listener: InstallStatusListener
    fun finish(ready: Boolean) = main.post {
      if (finished) return@post
      finished = true
      main.removeCallbacksAndMessages(null)
      client.unregisterListener(listener)
      done(ready)
    }
    listener = InstallStatusListener { update ->
      when (update.installState) {
        InstallState.STATE_COMPLETED -> finish(true)
        InstallState.STATE_FAILED, InstallState.STATE_CANCELED -> finish(false)
      }
    }
    main.postDelayed({ finish(false) }, MODEL_WAIT_MS)
    client.installModules(ModuleInstallRequest.newBuilder().addApi(segmenter).setListener(listener).build())
      .addOnSuccessListener { if (it.areModulesAlreadyInstalled()) finish(true) }
      .addOnFailureListener { finish(false) }
  }

  /** Nesne yoksa null döner. */
  private fun toAlphaBitmap(mask: FloatBuffer, width: Int, height: Int): Bitmap? {
    mask.rewind()
    var covered = 0
    val pixels = IntArray(width * height) {
      val confidence = mask.get()
      if (confidence > 0.5f) covered++
      ((confidence * 255).toInt().coerceIn(0, 255) shl 24) or 0xFFFFFF
    }
    if (covered < pixels.size / 500) return null
    return Bitmap.createBitmap(pixels, width, height, Bitmap.Config.ARGB_8888)
  }
}
