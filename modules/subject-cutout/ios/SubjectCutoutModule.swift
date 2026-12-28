import CoreImage
import ExpoModulesCore
import ImageIO
import Vision

private func cutoutError(_ code: String, _ message: String) -> Exception {
  Exception(name: "SubjectCutoutException", description: message, code: code)
}

public class SubjectCutoutModule: Module {
  private let context = CIContext()

  public func definition() -> ModuleDefinition {
    Name("SubjectCutout")

    AsyncFunction("createMaskAsync") { (uri: URL, x: Double, y: Double) -> [String: Any] in
      guard #available(iOS 17.0, *) else {
        throw cutoutError("ERR_CUTOUT_UNAVAILABLE", "Subject cutout needs iOS 17")
      }
      return try self.createMask(uri: uri, x: x, y: y)
    }
  }

  @available(iOS 17.0, *)
  private func createMask(uri: URL, x: Double, y: Double) throws -> [String: Any] {
    guard
      let source = CGImageSourceCreateWithURL(uri as CFURL, nil),
      let image = CGImageSourceCreateImageAtIndex(source, 0, nil)
    else {
      throw cutoutError("ERR_CUTOUT_FAILED", "Could not read the image")
    }

    let request = VNGenerateForegroundInstanceMaskRequest()
    let handler = VNImageRequestHandler(cgImage: image, options: [:])
    do {
      try handler.perform([request])
    } catch {
      // Simülatörde hep buraya düşer ("Could not create inference context"); gerçek cihazda dene.
      throw cutoutError("ERR_CUTOUT_UNAVAILABLE", error.localizedDescription)
    }

    guard let result = request.results?.first, !result.allInstances.isEmpty else {
      throw cutoutError("ERR_NO_SUBJECT", "No subject found")
    }

    let touched = instance(at: x, y, in: result.instanceMask)
    let instances = touched.map { IndexSet(integer: $0) } ?? result.allInstances
    let buffer = try result.generateScaledMaskForImage(forInstances: instances, from: handler)

    let mask = CIImage(cvPixelBuffer: buffer).applyingFilter("CIMaskToAlpha")
    guard
      let space = CGColorSpace(name: CGColorSpace.sRGB),
      let png = context.pngRepresentation(of: mask, format: .RGBA8, colorSpace: space)
    else {
      throw cutoutError("ERR_CUTOUT_FAILED", "Could not write the mask")
    }

    let file = FileManager.default.temporaryDirectory
      .appendingPathComponent("mask-\(UUID().uuidString).png")
    try png.write(to: file)
    return ["uri": file.absoluteString, "width": image.width, "height": image.height]
  }

  /// `instanceMask` her pikselde nesnenin sıra numarasını tutar; 0 arka plandır.
  private func instance(at x: Double, _ y: Double, in buffer: CVPixelBuffer) -> Int? {
    CVPixelBufferLockBaseAddress(buffer, .readOnly)
    defer { CVPixelBufferUnlockBaseAddress(buffer, .readOnly) }
    guard let base = CVPixelBufferGetBaseAddress(buffer) else { return nil }
    let width = CVPixelBufferGetWidth(buffer)
    let height = CVPixelBufferGetHeight(buffer)
    let column = min(max(Int(x * Double(width)), 0), width - 1)
    let row = min(max(Int(y * Double(height)), 0), height - 1)
    let label = base.load(
      fromByteOffset: row * CVPixelBufferGetBytesPerRow(buffer) + column, as: UInt8.self)
    return label == 0 ? nil : Int(label)
  }
}
