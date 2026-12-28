import Messages
import UIKit

/// Uygulamanın ortak klasöre koyduğu sticker'ları gösterir (modules/chat-share, syncMessages).
class MessagesViewController: MSMessagesAppViewController, MSStickerBrowserViewDataSource {
  private var stickers: [MSSticker] = []
  private let browser = MSStickerBrowserView(frame: .zero, stickerSize: .regular)
  private let empty = UILabel()

  override func viewDidLoad() {
    super.viewDidLoad()
    browser.dataSource = self
    empty.text =
      Locale.preferredLanguages.first?.hasPrefix("tr") == true
      ? "Daha sticker’ın yok.\nFolyo’da yap, burada çıksın." : "No stickers yet.\nMake one in Folyo and it shows up here."
    empty.numberOfLines = 0
    empty.textAlignment = .center
    empty.textColor = .secondaryLabel
    empty.font = .preferredFont(forTextStyle: .body)
    for item in [browser, empty] {
      item.translatesAutoresizingMaskIntoConstraints = false
      view.addSubview(item)
      NSLayoutConstraint.activate([
        item.leadingAnchor.constraint(equalTo: view.leadingAnchor),
        item.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        item.topAnchor.constraint(equalTo: view.topAnchor),
        item.bottomAnchor.constraint(equalTo: view.bottomAnchor),
      ])
    }
  }

  override func willBecomeActive(with conversation: MSConversation) {
    super.willBecomeActive(with: conversation)
    stickers = load()
    empty.isHidden = !stickers.isEmpty
    browser.isHidden = stickers.isEmpty
    browser.reloadData()
  }

  func numberOfStickers(in stickerBrowserView: MSStickerBrowserView) -> Int { stickers.count }
  func stickerBrowserView(_ stickerBrowserView: MSStickerBrowserView, stickerAt index: Int) -> MSSticker { stickers[index] }

  private func load() -> [MSSticker] {
    guard
      let root = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.com.pixel.folyosticker"),
      let data = try? Data(contentsOf: root.appendingPathComponent("stickers.json")),
      let names = try? JSONDecoder().decode([String].self, from: data)
    else { return [] }
    let folder = root.appendingPathComponent("stickers", isDirectory: true)
    return names.compactMap {
      try? MSSticker(contentsOfFileURL: folder.appendingPathComponent($0), localizedDescription: "Folyo sticker")
    }
  }
}
