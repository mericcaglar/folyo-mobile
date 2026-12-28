package app.folyosticker.chat

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.net.Uri
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream

/**
 * WhatsApp'a verilen paketlerin kopyası: files/chat-packs/<id>/{pack.json, tray.png, sticker'lar}.
 * Uygulamada paket silinse de burada durur; WhatsApp eklenmiş paketi okumaya devam eder.
 */
internal class PackStore(context: Context) {
  private val root = File(context.filesDir, "chat-packs")

  fun save(pack: ChatPack) {
    val folder = folder(pack.id) ?: throw IllegalArgumentException("Bad pack id")
    val next = File(root, "${pack.id}.next")
    next.deleteRecursively()
    next.mkdirs()
    val stickers = JSONArray()
    pack.stickers.forEach { sticker ->
      stickers.put(
        JSONObject()
          .put("image", copy(sticker.uri, next))
          .put("emojis", JSONArray(sticker.emojis))
          .put("sound", sticker.soundUri?.let { copy(it, next) } ?: "")
      )
    }
    writeTray(file(pack.stickers.first().uri), File(next, TRAY))
    File(next, INFO).writeText(
      JSONObject()
        .put("id", pack.id).put("name", pack.name).put("publisher", pack.publisher)
        .put("version", pack.version).put("animated", pack.animated).put("stickers", stickers)
        .toString()
    )
    folder.deleteRecursively()
    check(next.renameTo(folder)) { "Could not save the pack" }
  }

  fun all(): List<JSONObject> =
    root.listFiles().orEmpty().filter { it.isDirectory && !it.name.endsWith(".next") }.mapNotNull { read(it.name) }

  fun read(id: String): JSONObject? {
    val info = folder(id)?.let { File(it, INFO) } ?: return null
    return if (info.isFile) JSONObject(info.readText()) else null
  }

  /** Yalnız paketin kendi listesindeki dosyayı verir. */
  fun asset(id: String, name: String): File? {
    val pack = read(id) ?: return null
    val stickers = pack.getJSONArray("stickers")
    val listed = name == TRAY || (0 until stickers.length()).any {
      val sticker = stickers.getJSONObject(it)
      name == sticker.getString("image") || name == sticker.getString("sound")
    }
    return if (listed) File(folder(id), name).takeIf { it.isFile } else null
  }

  private fun folder(id: String) = if (ID.matches(id)) File(root, id) else null

  private fun copy(uri: String, folder: File): String {
    val source = file(uri)
    source.copyTo(File(folder, source.name), overwrite = true)
    return source.name
  }

  private fun writeTray(source: File, target: File) {
    val image = BitmapFactory.decodeFile(source.path) ?: throw IllegalArgumentException("Could not read ${source.name}")
    val side = 96f
    val scale = minOf(side / image.width, side / image.height)
    val width = image.width * scale
    val height = image.height * scale
    val tray = Bitmap.createBitmap(side.toInt(), side.toInt(), Bitmap.Config.ARGB_8888)
    val left = (side - width) / 2
    val top = (side - height) / 2
    Canvas(tray).drawBitmap(image, null, RectF(left, top, left + width, top + height), Paint(Paint.FILTER_BITMAP_FLAG))
    FileOutputStream(target).use { tray.compress(Bitmap.CompressFormat.PNG, 100, it) }
    image.recycle()
    tray.recycle()
  }

  companion object {
    const val TRAY = "tray.png"
    private const val INFO = "pack.json"
    private val ID = Regex("[A-Za-z0-9_-]{1,128}")

    fun file(uri: String) = File(requireNotNull(Uri.parse(uri).path))
  }
}
