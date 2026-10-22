import CryptoKit
import UIKit

/// Loads flag images from the app bundle, or from Wikimedia Commons (via Wikidata) with
/// memory and disk caching so remote flags work offline after the first view.
actor FlagImageLoader {
    static let shared = FlagImageLoader()

    enum LoadError: Error {
        case noFlag
        case wikidataHasNoFlag(String)
        case badResponse
    }

    /// Wikimedia asks API clients to identify themselves.
    private static let userAgent = "FlagApp/1.0 (iOS flag-learning app; https://github.com/julesherve/flagapp)"
    private static let thumbnailWidth = 480

    private let memory = NSCache<NSString, UIImage>()
    private var inFlight: [String: Task<UIImage, Error>] = [:]
    private let session: URLSession
    private let cacheDirectory: URL
    private let fileNamesURL: URL
    private var commonsFileNames: [String: String]

    init() {
        let configuration = URLSessionConfiguration.default
        configuration.httpAdditionalHeaders = ["User-Agent": Self.userAgent]
        session = URLSession(configuration: configuration)

        let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0]
        cacheDirectory = caches.appendingPathComponent("Flags", isDirectory: true)
        try? FileManager.default.createDirectory(at: cacheDirectory, withIntermediateDirectories: true)

        let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: support, withIntermediateDirectories: true)
        fileNamesURL = support.appendingPathComponent("wikidata-flag-files.json")
        commonsFileNames = (try? JSONDecoder().decode([String: String].self, from: Data(contentsOf: fileNamesURL))) ?? [:]
        memory.countLimit = 400
    }

    /// Synchronous lookup for bundled flags so lists don't flash a placeholder.
    static func bundledImage(for source: FlagSource) -> UIImage? {
        BundledFlagCache.shared.image(for: source)
    }

    func image(for source: FlagSource) async throws -> UIImage {
        let key = source.cacheKey
        if let image = memory.object(forKey: key as NSString) { return image }
        if let task = inFlight[key] { return try await task.value }

        let task = Task { try await self.load(source) }
        inFlight[key] = task
        defer { inFlight[key] = nil }

        let image = try await task.value
        memory.setObject(image, forKey: key as NSString)
        return image
    }

    // MARK: - Loading

    private func load(_ source: FlagSource) async throws -> UIImage {
        switch source {
        case .asset:
            guard let image = Self.bundledImage(for: source) else { throw LoadError.noFlag }
            return image
        case .commons(let fileName):
            return try await commonsImage(fileName: fileName, cacheKey: source.cacheKey)
        case .wikidata(let qid):
            let fileName = try await flagFileName(forWikidataID: qid)
            return try await commonsImage(fileName: fileName, cacheKey: source.cacheKey)
        case .none:
            throw LoadError.noFlag
        }
    }

    private func commonsImage(fileName: String, cacheKey: String) async throws -> UIImage {
        let diskURL = cacheDirectory.appendingPathComponent(Self.safeFileName(cacheKey) + ".png")
        if let data = try? Data(contentsOf: diskURL), let image = UIImage(data: data) {
            return image
        }

        let encoded = fileName.replacingOccurrences(of: " ", with: "_")
            .addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? fileName
        guard let url = URL(string: "https://commons.wikimedia.org/wiki/Special:FilePath/\(encoded)?width=\(Self.thumbnailWidth)") else {
            throw LoadError.badResponse
        }
        let (data, response) = try await session.data(from: url)
        guard (response as? HTTPURLResponse)?.statusCode == 200, let image = UIImage(data: data) else {
            throw LoadError.badResponse
        }
        try? data.write(to: diskURL, options: .atomic)
        return image
    }

    /// Resolves a Wikidata item's current "flag image" (P41) to a Commons file name.
    private func flagFileName(forWikidataID qid: String) async throws -> String {
        if let cached = commonsFileNames[qid] { return cached }

        var components = URLComponents(string: "https://www.wikidata.org/w/api.php")!
        components.queryItems = [
            URLQueryItem(name: "action", value: "wbgetclaims"),
            URLQueryItem(name: "entity", value: qid),
            URLQueryItem(name: "property", value: "P41"),
            URLQueryItem(name: "format", value: "json"),
        ]
        let (data, _) = try await session.data(from: components.url!)
        guard let fileName = Self.currentFlagFileName(fromClaimsJSON: data) else {
            throw LoadError.wikidataHasNoFlag(qid)
        }
        commonsFileNames[qid] = fileName
        if let encoded = try? JSONEncoder().encode(commonsFileNames) {
            try? encoded.write(to: fileNamesURL, options: .atomic)
        }
        return fileName
    }

    /// Picks the preferred-rank flag, else a normal-rank one without an end date (P582),
    /// so historical flags aren't shown for current regions.
    static func currentFlagFileName(fromClaimsJSON data: Data) -> String? {
        guard let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let claims = (root["claims"] as? [String: Any])?["P41"] as? [[String: Any]] else {
            return nil
        }

        func fileName(_ claim: [String: Any]) -> String? {
            ((claim["mainsnak"] as? [String: Any])?["datavalue"] as? [String: Any])?["value"] as? String
        }
        func hasEndDate(_ claim: [String: Any]) -> Bool {
            (claim["qualifiers"] as? [String: Any])?["P582"] != nil
        }

        let active = claims.filter { ($0["rank"] as? String) != "deprecated" }
        let preferred = active.first { ($0["rank"] as? String) == "preferred" }
        let current = active.first { !hasEndDate($0) }
        return (preferred ?? current ?? active.first).flatMap(fileName)
    }

    private static func safeFileName(_ key: String) -> String {
        SHA256.hash(data: Data(key.utf8)).map { String(format: "%02x", $0) }.joined()
    }
}

/// Decoded bundled flags, shared so scrolling grids don't re-decode PNGs.
final class BundledFlagCache: @unchecked Sendable {
    static let shared = BundledFlagCache()
    private let cache = NSCache<NSString, UIImage>()

    /// `.asset("Countries/Japan")` loads `Flags/Countries/Japan.png` from the app bundle.
    func image(for source: FlagSource) -> UIImage? {
        guard case .asset(let path) = source else { return nil }
        if let image = cache.object(forKey: path as NSString) { return image }
        var components = path.split(separator: "/").map(String.init)
        guard let name = components.popLast(),
              let url = Bundle.main.url(forResource: name, withExtension: "png",
                                        subdirectory: (["Flags"] + components).joined(separator: "/")),
              let image = UIImage(contentsOfFile: url.path) else {
            return nil
        }
        cache.setObject(image, forKey: path as NSString)
        return image
    }
}
