import UIKit

/// Telegram ve iMessage WebP almaz; ikisi de PNG ister ve boyuta sınır koyar.
enum StickerImage {
  static func png(from url: URL, maxBytes: Int) throws -> Data {
    guard let image = UIImage(contentsOfFile: url.path)?.cgImage else {
      throw chatError("ERR_CHAT_SHARE", "Could not read \(url.lastPathComponent)")
    }
    // Rengin alt bitleri silindikçe PNG küçülür; 3 bitte göz farkı zor seçer.
    for bits in 0...4 {
      if let data = encode(image, droppingBits: bits), data.count <= maxBytes { return data }
    }
    throw chatError("ERR_CHAT_SHARE", "\(url.lastPathComponent) is too big")
  }

  static func tray(from url: URL) throws -> Data {
    guard let image = UIImage(contentsOfFile: url.path) else {
      throw chatError("ERR_CHAT_SHARE", "Could not read \(url.lastPathComponent)")
    }
    let side = 96.0
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = false
    let scale = min(side / image.size.width, side / image.size.height)
    let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
    return UIGraphicsImageRenderer(size: CGSize(width: side, height: side), format: format).pngData { _ in
      image.draw(in: CGRect(x: (side - size.width) / 2, y: (side - size.height) / 2, width: size.width, height: size.height))
    }
  }

  private static func encode(_ image: CGImage, droppingBits bits: Int) -> Data? {
    if bits == 0 { return UIImage(cgImage: image).pngData() }
    guard
      let space = CGColorSpace(name: CGColorSpace.sRGB),
      let context = CGContext(
        data: nil, width: image.width, height: image.height, bitsPerComponent: 8, bytesPerRow: image.width * 4,
        space: space, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
    else { return nil }
    context.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
    guard let base = context.data else { return nil }
    let count = image.width * image.height * 4
    let pixels = base.bindMemory(to: UInt8.self, capacity: count)
    let mask = UInt8(truncatingIfNeeded: 0xFF << bits)
    // Saydamlık da aynı adımla yuvarlanır; yoksa renk saydamlığı aşar ve kenar bozulur.
    for i in 0..<count where pixels[i] != 255 { pixels[i] &= mask }
    return context.makeImage().flatMap { UIImage(cgImage: $0).pngData() }
  }
}
