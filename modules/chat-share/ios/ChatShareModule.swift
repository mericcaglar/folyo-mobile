import ExpoModulesCore
import UIKit

func chatError(_ code: String, _ message: String) -> Exception {
  Exception(name: "ChatShareException", description: message, code: code)
}

struct ChatSticker: Record {
  @Field var uri = URL(fileURLWithPath: "/")
  @Field var emojis: [String] = []
  @Field var soundUri: URL?
}

struct ChatPack: Record {
  @Field var id = ""
  @Field var name = ""
  @Field var publisher = ""
  @Field var animated = false
  @Field var stickers: [ChatSticker] = []
}

private enum ChatApp: String, Enumerable {
  case whatsapp, telegram

  var probe: URL { URL(string: self == .whatsapp ? "whatsapp://" : "tg://")! }
  var importer: URL { URL(string: self == .whatsapp ? "whatsapp://stickerPack" : "tg://importStickers")! }
  var pasteboardType: String {
    self == .whatsapp ? "net.whatsapp.third-party.sticker-pack" : "org.telegram.third-party.stickerset"
  }
}

/// iMessage uzantısı aynı klasörü okur (targets/messages).
private let appGroup = "group.com.pixel.folyosticker"

public class ChatShareModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ChatShare")

    Function("isInstalled") { (app: ChatApp) -> Bool in
      if Thread.isMainThread { return UIApplication.shared.canOpenURL(app.probe) }
      return DispatchQueue.main.sync { UIApplication.shared.canOpenURL(app.probe) }
    }

    AsyncFunction("addToWhatsApp") { (pack: ChatPack) async throws -> String in
      guard let first = pack.stickers.first else { throw chatError("ERR_CHAT_SHARE", "Empty pack") }
      let stickers = try pack.stickers.map { sticker -> [String: Any] in
        var item: [String: Any] = [
          "image_data": try Data(contentsOf: sticker.uri).base64EncodedString(),
          "emojis": sticker.emojis,
        ]
        if let sound = sticker.soundUri { item["sound_data"] = try Data(contentsOf: sound).base64EncodedString() }
        return item
      }
      try await self.send(
        [
          "identifier": pack.id, "name": pack.name, "publisher": pack.publisher,
          "tray_image": try StickerImage.tray(from: first.uri).base64EncodedString(),
          "animated_sticker_pack": pack.animated, "stickers": stickers,
        ], to: .whatsapp)
      return "opened"
    }

    AsyncFunction("addToTelegram") { (stickers: [ChatSticker]) async throws in
      let items = try stickers.map { sticker -> [String: Any] in
        [
          "data": try StickerImage.png(from: sticker.uri, maxBytes: 512 * 1024).base64EncodedString(),
          "mimeType": "image/png", "emojis": sticker.emojis,
        ]
      }
      try await self.send(
        ["software": "folyo", "isAnimated": false, "isVideo": false, "stickers": items], to: .telegram)
    }

    AsyncFunction("shareImages") { (uris: [URL]) async throws in
      let folder = FileManager.default.temporaryDirectory.appendingPathComponent("share", isDirectory: true)
      try? FileManager.default.removeItem(at: folder)
      try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
      let files = try uris.enumerated().map { index, uri -> URL in
        let file = folder.appendingPathComponent("folyo-\(index + 1).png")
        try StickerImage.png(from: uri, maxBytes: .max).write(to: file)
        return file
      }
      try await self.present(files)
    }

    AsyncFunction("syncMessages") { (uris: [URL]) in
      guard let root = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroup) else {
        throw chatError("ERR_CHAT_SHARE", "App group is missing")
      }
      let folder = root.appendingPathComponent("stickers", isDirectory: true)
      let manager = FileManager.default
      try manager.createDirectory(at: folder, withIntermediateDirectories: true)
      var names: [String] = []
      for uri in uris {
        let name = uri.deletingPathExtension().lastPathComponent + ".png"
        let file = folder.appendingPathComponent(name)
        if !manager.fileExists(atPath: file.path) {
          // Bir sticker çevrilemezse ötekiler yine Mesajlar'a gitsin.
          guard let data = try? StickerImage.png(from: uri, maxBytes: 500 * 1024) else { continue }
          try data.write(to: file, options: .atomic)
        }
        names.append(name)
      }
      try JSONEncoder().encode(names).write(to: root.appendingPathComponent("stickers.json"), options: .atomic)
      for old in try manager.contentsOfDirectory(atPath: folder.path) where !names.contains(old) {
        try? manager.removeItem(at: folder.appendingPathComponent(old))
      }
    }
  }

  /// Paket panoya yazılır, uygulama açılınca oradan okur. Pano bir dakikada silinir, başka cihaza gitmez.
  @MainActor
  private func send(_ json: [String: Any], to app: ChatApp) async throws {
    guard UIApplication.shared.canOpenURL(app.probe) else {
      throw chatError("ERR_APP_MISSING", "\(app.rawValue) is not installed")
    }
    UIPasteboard.general.setItems(
      [[app.pasteboardType: try JSONSerialization.data(withJSONObject: json)]],
      options: [.localOnly: true, .expirationDate: Date(timeIntervalSinceNow: 60)])
    guard await UIApplication.shared.open(app.importer) else {
      throw chatError("ERR_CHAT_SHARE", "Could not open \(app.rawValue)")
    }
  }

  @MainActor
  private func present(_ files: [URL]) async throws {
    guard let screen = appContext?.utilities?.currentViewController() else {
      throw chatError("ERR_CHAT_SHARE", "No screen to present on")
    }
    let sheet = UIActivityViewController(activityItems: files, applicationActivities: nil)
    sheet.popoverPresentationController?.sourceView = screen.view
    await withCheckedContinuation { (done: CheckedContinuation<Void, Never>) in
      screen.present(sheet, animated: true) { done.resume() }
    }
  }
}
