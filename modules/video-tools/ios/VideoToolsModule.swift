import AVFoundation
import CoreImage
import ExpoModulesCore
import ImageIO
import UniformTypeIdentifiers
import Vision

private func videoError(_ code: String, _ message: String) -> Exception {
  Exception(name: "VideoToolsException", description: message, code: code)
}

struct FrameOptions: Record {
  @Field var start: Double = 0
  @Field var duration: Double = 4
  @Field var count: Int = 1
  @Field var maxSide: Double = 512
  @Field var cut: Bool = false
}

public class VideoToolsModule: Module {
  private let context = CIContext()

  public func definition() -> ModuleDefinition {
    Name("VideoTools")

    AsyncFunction("extractFrames") { (uri: URL, options: FrameOptions) -> [String: Any] in
      try self.extractFrames(uri: uri, options: options)
    }

    AsyncFunction("extractAudio") { (uri: URL, start: Double, duration: Double) async throws -> String? in
      try await self.extractAudio(uri: uri, start: start, duration: duration)
    }

    AsyncFunction("encodeVideo") { (frames: [URL], frameMs: Int, seconds: Double, audio: URL?) async throws -> String in
      try await self.encodeVideo(frames: frames, frameMs: frameMs, seconds: seconds, audio: audio)
    }
  }

  private func temporary(_ name: String) -> URL {
    FileManager.default.temporaryDirectory.appendingPathComponent("\(UUID().uuidString)-\(name)")
  }

  // MARK: Kareler

  private func extractFrames(uri: URL, options: FrameOptions) throws -> [String: Any] {
    if options.cut, #unavailable(iOS 17.0) {
      throw videoError("ERR_CUTOUT_UNAVAILABLE", "Subject cutout needs iOS 17")
    }
    let count = max(1, options.count)
    let step = options.duration / Double(count)
    let generator = AVAssetImageGenerator(asset: AVURLAsset(url: uri))
    generator.appliesPreferredTrackTransform = true
    generator.maximumSize = CGSize(width: options.maxSide, height: options.maxSide)
    let tolerance = CMTime(seconds: step / 2, preferredTimescale: 600)
    generator.requestedTimeToleranceBefore = tolerance
    generator.requestedTimeToleranceAfter = tolerance

    var uris: [String?] = []
    var size = CGSize.zero
    for index in 0..<count {
      try autoreleasepool {
        let time = CMTime(seconds: options.start + step * Double(index), preferredTimescale: 600)
        // Son kare videonun sonunu bir parça aşabilir; o kare atlanır.
        guard let frame = try? generator.copyCGImage(at: time, actualTime: nil) else {
          uris.append(nil)
          return
        }
        size = CGSize(width: frame.width, height: frame.height)
        if options.cut, #available(iOS 17.0, *) {
          let cut = try self.cutout(frame)
          uris.append(try cut.map { try self.write($0, type: .png) })
        } else {
          uris.append(try self.write(frame, type: .jpeg))
        }
      }
    }
    // Nesnenin bulunamadığı karede bir önceki görünür; baştakiler ilk bulunanı alır.
    guard let first = uris.compactMap({ $0 }).first else {
      throw size == .zero
        ? videoError("ERR_VIDEO", "Could not read the video") : videoError("ERR_NO_SUBJECT", "No subject found")
    }
    var last = first
    let filled = uris.map { uri -> String in
      last = uri ?? last
      return last
    }
    return ["uris": filled, "width": Int(size.width), "height": Int(size.height)]
  }

  @available(iOS 17.0, *)
  private func cutout(_ image: CGImage) throws -> CGImage? {
    let request = VNGenerateForegroundInstanceMaskRequest()
    let handler = VNImageRequestHandler(cgImage: image, options: [:])
    do {
      try handler.perform([request])
    } catch {
      throw videoError("ERR_CUTOUT_UNAVAILABLE", error.localizedDescription)
    }
    guard let result = request.results?.first, !result.allInstances.isEmpty else { return nil }
    let buffer = try result.generateMaskedImage(
      ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: false)
    let masked = CIImage(cvPixelBuffer: buffer)
    return context.createCGImage(masked, from: masked.extent)
  }

  private func write(_ image: CGImage, type: UTType) throws -> String {
    let file = temporary(type == .png ? "frame.png" : "frame.jpg")
    guard let target = CGImageDestinationCreateWithURL(file as CFURL, type.identifier as CFString, 1, nil) else {
      throw videoError("ERR_VIDEO", "Could not write a frame")
    }
    CGImageDestinationAddImage(target, image, [kCGImageDestinationLossyCompressionQuality: 0.92] as CFDictionary)
    guard CGImageDestinationFinalize(target) else { throw videoError("ERR_VIDEO", "Could not write a frame") }
    return file.absoluteString
  }

  // MARK: Ses

  private func extractAudio(uri: URL, start: Double, duration: Double) async throws -> String? {
    let asset = AVURLAsset(url: uri)
    guard try await !asset.loadTracks(withMediaType: .audio).isEmpty,
      let export = AVAssetExportSession(asset: asset, presetName: AVAssetExportPresetAppleM4A)
    else { return nil }
    let file = temporary("sound.m4a")
    export.timeRange = CMTimeRange(
      start: CMTime(seconds: start, preferredTimescale: 600), duration: CMTime(seconds: duration, preferredTimescale: 600))
    try await run(export, to: file, as: .m4a)
    return file.absoluteString
  }

  private func run(_ export: AVAssetExportSession, to file: URL, as type: AVFileType) async throws {
    export.outputURL = file
    export.outputFileType = type
    await export.export()
    guard export.status == .completed else {
      throw videoError("ERR_VIDEO", export.error?.localizedDescription ?? "Export failed")
    }
  }

  // MARK: Kısa video

  private func encodeVideo(frames: [URL], frameMs: Int, seconds: Double, audio: URL?) async throws -> String {
    guard let first = frames.first, let sample = image(at: first), frameMs > 0 else {
      throw videoError("ERR_VIDEO", "No frames")
    }
    let width = sample.width / 2 * 2
    let height = sample.height / 2 * 2
    let silent = temporary("clip.mp4")
    let writer = try AVAssetWriter(outputURL: silent, fileType: .mp4)
    let input = AVAssetWriterInput(
      mediaType: .video,
      outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height])
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(
      assetWriterInput: input,
      sourcePixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String: width, kCVPixelBufferHeightKey as String: height,
      ])
    writer.add(input)
    guard writer.startWriting() else { throw writer.error ?? videoError("ERR_VIDEO", "Could not start writing") }
    writer.startSession(atSourceTime: .zero)

    let total = max(1, Int((seconds * 1000 / Double(frameMs)).rounded()))
    for index in 0..<total {
      while !input.isReadyForMoreMediaData {
        guard writer.status == .writing else { throw writer.error ?? videoError("ERR_VIDEO", "Writing stopped") }
        try await Task.sleep(nanoseconds: 5_000_000)
      }
      try autoreleasepool {
        guard let pool = adaptor.pixelBufferPool, let frame = image(at: frames[index % frames.count]),
          let buffer = draw(frame, in: pool, width: width, height: height),
          adaptor.append(buffer, withPresentationTime: CMTime(value: CMTimeValue(index * frameMs), timescale: 1000))
        else { throw writer.error ?? videoError("ERR_VIDEO", "Could not add a frame") }
      }
    }
    writer.endSession(atSourceTime: CMTime(value: CMTimeValue(total * frameMs), timescale: 1000))
    input.markAsFinished()
    await writer.finishWriting()
    guard writer.status == .completed else { throw writer.error ?? videoError("ERR_VIDEO", "Could not finish writing") }
    guard let audio else { return silent.absoluteString }
    return try await addSound(audio, to: silent).absoluteString
  }

  private func addSound(_ audio: URL, to video: URL) async throws -> URL {
    let picture = AVURLAsset(url: video)
    let sound = AVURLAsset(url: audio)
    let mix = AVMutableComposition()
    let length = try await picture.load(.duration)
    guard let source = try await picture.loadTracks(withMediaType: .video).first,
      let target = mix.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)
    else { throw videoError("ERR_VIDEO", "Could not add sound") }
    try target.insertTimeRange(CMTimeRange(start: .zero, duration: length), of: source, at: .zero)
    if let voice = try await sound.loadTracks(withMediaType: .audio).first,
      let track = mix.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) {
      let voiceLength = CMTimeMinimum(try await sound.load(.duration), length)
      try track.insertTimeRange(CMTimeRange(start: .zero, duration: voiceLength), of: voice, at: .zero)
    }
    guard let export = AVAssetExportSession(asset: mix, presetName: AVAssetExportPresetPassthrough) else {
      throw videoError("ERR_VIDEO", "Could not add sound")
    }
    let file = temporary("clip.mp4")
    try await run(export, to: file, as: .mp4)
    try? FileManager.default.removeItem(at: video)
    return file
  }

  private func image(at uri: URL) -> CGImage? {
    CGImageSourceCreateWithURL(uri as CFURL, nil).flatMap { CGImageSourceCreateImageAtIndex($0, 0, nil) }
  }

  private func draw(_ image: CGImage, in pool: CVPixelBufferPool, width: Int, height: Int) -> CVPixelBuffer? {
    var made: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, pool, &made)
    guard let buffer = made else { return nil }
    CVPixelBufferLockBaseAddress(buffer, [])
    defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
    let canvas = CGContext(
      data: CVPixelBufferGetBaseAddress(buffer), width: width, height: height, bitsPerComponent: 8,
      bytesPerRow: CVPixelBufferGetBytesPerRow(buffer), space: CGColorSpaceCreateDeviceRGB(),
      bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)
    canvas?.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
    return canvas == nil ? nil : buffer
  }
}
