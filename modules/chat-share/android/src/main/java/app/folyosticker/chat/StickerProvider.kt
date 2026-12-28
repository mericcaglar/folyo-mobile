package app.folyosticker.chat

import android.content.ContentProvider
import android.content.ContentValues
import android.content.res.AssetFileDescriptor
import android.database.Cursor
import android.database.MatrixCursor
import android.net.Uri
import android.os.ParcelFileDescriptor
import org.json.JSONObject

/** Yol ve sütun adlarını WhatsApp belirler, değiştirme: github.com/WhatsApp/stickers */
class StickerProvider : ContentProvider() {
  private val packs by lazy { PackStore(requireNotNull(context)) }

  override fun onCreate() = true

  override fun query(
    uri: Uri, projection: Array<out String>?, selection: String?, selectionArgs: Array<out String>?, sortOrder: String?
  ): Cursor {
    val path = uri.pathSegments
    val cursor = when {
      path.size == 1 && path[0] == METADATA -> packCursor(packs.all())
      path.size == 2 && path[0] == METADATA -> packCursor(listOfNotNull(packs.read(path[1])))
      path.size == 2 && path[0] == STICKERS -> stickerCursor(packs.read(path[1]))
      else -> throw IllegalArgumentException("Unknown URI: $uri")
    }
    cursor.setNotificationUri(requireNotNull(context).contentResolver, uri)
    return cursor
  }

  override fun openAssetFile(uri: Uri, mode: String): AssetFileDescriptor? {
    val path = uri.pathSegments
    if (path.size != 3 || path[0] != ASSET) return null
    val file = packs.asset(path[1], path[2]) ?: return null
    val descriptor = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
    return AssetFileDescriptor(descriptor, 0, AssetFileDescriptor.UNKNOWN_LENGTH)
  }

  override fun getType(uri: Uri): String {
    val path = uri.pathSegments
    val authority = uri.authority
    return when {
      path.size == 1 && path[0] == METADATA -> "vnd.android.cursor.dir/vnd.$authority.$METADATA"
      path.size == 2 && path[0] == METADATA -> "vnd.android.cursor.item/vnd.$authority.$METADATA"
      path.size == 2 && path[0] == STICKERS -> "vnd.android.cursor.dir/vnd.$authority.$STICKERS"
      path.size == 3 && path[0] == ASSET -> when (path[2].substringAfterLast('.')) {
        "png" -> "image/png"
        "m4a" -> "audio/mp4"
        "opus" -> "audio/ogg"
        else -> "image/webp"
      }
      else -> throw IllegalArgumentException("Unknown URI: $uri")
    }
  }

  private fun packCursor(list: List<JSONObject>) = MatrixCursor(
    arrayOf(
      "sticker_pack_identifier", "sticker_pack_name", "sticker_pack_publisher", "sticker_pack_icon",
      "android_play_store_link", "ios_app_download_link", "sticker_pack_publisher_email",
      "sticker_pack_publisher_website", "sticker_pack_privacy_policy_website",
      "sticker_pack_license_agreement_website", "image_data_version", "whatsapp_will_not_cache_stickers",
      "animated_sticker_pack"
    )
  ).apply {
    list.forEach {
      addRow(
        arrayOf<Any>(
          it.getString("id"), it.getString("name"), it.getString("publisher"), PackStore.TRAY,
          "", "", "", "", "", "", it.getString("version"), 0, if (it.getBoolean("animated")) 1 else 0
        )
      )
    }
  }

  private fun stickerCursor(pack: JSONObject?) = MatrixCursor(
    arrayOf("sticker_file_name", "sticker_emoji", "sticker_accessibility_text", "sticker_sound_file_name")
  ).apply {
    val stickers = pack?.getJSONArray("stickers") ?: return@apply
    for (i in 0 until stickers.length()) {
      val sticker = stickers.getJSONObject(i)
      addRow(arrayOf<Any>(sticker.getString("image"), sticker.getJSONArray("emojis").join(",").replace("\"", ""), "", sticker.getString("sound")))
    }
  }

  override fun insert(uri: Uri, values: ContentValues?): Uri? = throw UnsupportedOperationException()
  override fun delete(uri: Uri, selection: String?, selectionArgs: Array<out String>?): Int = throw UnsupportedOperationException()
  override fun update(uri: Uri, values: ContentValues?, selection: String?, selectionArgs: Array<out String>?): Int =
    throw UnsupportedOperationException()

  private companion object {
    const val METADATA = "metadata"
    const val STICKERS = "stickers"
    const val ASSET = "stickers_asset"
  }
}
