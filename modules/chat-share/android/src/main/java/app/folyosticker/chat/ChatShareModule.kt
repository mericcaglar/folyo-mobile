package app.folyosticker.chat

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.core.content.FileProvider
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File
import java.io.FileOutputStream

class ChatSticker : Record {
  @Field val uri: String = ""
  @Field val emojis: List<String> = emptyList()
  @Field val soundUri: String? = null
}

class ChatPack : Record {
  @Field val id: String = ""
  @Field val name: String = ""
  @Field val publisher: String = ""
  @Field val version: String = "1"
  @Field val animated: Boolean = false
  @Field val stickers: List<ChatSticker> = emptyList()
}

private const val ADD_PACK = 4207
private const val TELEGRAM_ACTION = "org.telegram.messenger.CREATE_STICKER_PACK"
private val WHATSAPPS = listOf("com.whatsapp", "com.whatsapp.w4b")

private fun missing(app: String) = CodedException("ERR_APP_MISSING", "$app is not installed", null)

class ChatShareModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val activity: Activity
    get() = appContext.currentActivity ?: throw Exceptions.MissingActivity()

  private var waiting: Promise? = null

  override fun definition() = ModuleDefinition {
    Name("ChatShare")

    Function("isInstalled") { app: String ->
      if (app == "whatsapp") whatsApps().isNotEmpty() else telegramIntent().resolveActivity(context.packageManager) != null
    }

    AsyncFunction("addToWhatsApp") { pack: ChatPack, promise: Promise ->
      val apps = whatsApps()
      if (apps.isEmpty()) throw missing("WhatsApp")
      PackStore(context).save(pack)
      context.contentResolver.notifyChange(Uri.parse("content://${context.packageName}.stickers/metadata"), null)
      val intent = Intent("com.whatsapp.intent.action.ENABLE_STICKER_PACK")
        .putExtra("sticker_pack_id", pack.id)
        .putExtra("sticker_pack_authority", "${context.packageName}.stickers")
        .putExtra("sticker_pack_name", pack.name)
      // İkisi de kuruluysa hangisine ekleneceğini kişi seçer.
      val target = if (apps.size == 1) intent.setPackage(apps[0]) else Intent.createChooser(intent, null)
      waiting?.resolve("cancelled")
      waiting = promise
      try {
        activity.startActivityForResult(target, ADD_PACK)
      } catch (error: ActivityNotFoundException) {
        waiting = null
        throw missing("WhatsApp")
      }
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode != ADD_PACK) return@OnActivityResult
      val promise = waiting ?: return@OnActivityResult
      waiting = null
      val problem = payload.data?.getStringExtra("validation_error")
      when {
        problem != null -> promise.reject("ERR_REJECTED", problem, null)
        payload.resultCode == Activity.RESULT_OK -> promise.resolve("added")
        else -> promise.resolve("cancelled")
      }
    }

    AsyncFunction("addToTelegram") { stickers: List<ChatSticker> ->
      val intent = telegramIntent()
        .putExtra("IMPORTER", context.packageName)
        .putStringArrayListExtra("STICKER_EMOJIS", ArrayList(stickers.map { it.emojis.joinToString("") }))
      try {
        activity.startActivity(withFiles(intent, exportPngs(stickers.map { it.uri })))
      } catch (error: ActivityNotFoundException) {
        throw missing("Telegram")
      }
    }

    AsyncFunction("shareImages") { uris: List<String> ->
      val intent = Intent(Intent.ACTION_SEND_MULTIPLE).setType("image/png")
      activity.startActivity(Intent.createChooser(withFiles(intent, exportPngs(uris)), null))
    }
  }

  private fun telegramIntent() = Intent(TELEGRAM_ACTION).setType("image/*")

  private fun withFiles(intent: Intent, files: ArrayList<Uri>): Intent {
    intent.putParcelableArrayListExtra(Intent.EXTRA_STREAM, files)
    intent.clipData = clip(files)
    return intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
  }

  /** Okuma izni ancak clipData'daki adreslere verilir. */
  private fun clip(files: List<Uri>) =
    ClipData.newRawUri(null, files.first()).apply {
      files.drop(1).forEach { addItem(ClipData.Item(it)) }
    }

  private fun exportPngs(uris: List<String>): ArrayList<Uri> {
    val folder = File(context.cacheDir, "chat-share")
    folder.deleteRecursively()
    folder.mkdirs()
    return ArrayList(
      uris.mapIndexed { index, uri ->
        val image = BitmapFactory.decodeFile(PackStore.file(uri).path)
          ?: throw CodedException("ERR_CHAT_SHARE", "Could not read $uri", null)
        val file = File(folder, "folyo-${index + 1}.png")
        FileOutputStream(file).use { image.compress(Bitmap.CompressFormat.PNG, 100, it) }
        image.recycle()
        FileProvider.getUriForFile(context, "${context.packageName}.chatshare", file)
      }
    )
  }

  private fun whatsApps() = WHATSAPPS.filter {
    try {
      context.packageManager.getApplicationInfo(it, 0).enabled
    } catch (error: PackageManager.NameNotFoundException) {
      false
    }
  }
}
