import CoreLocation
import Foundation

/// A map pack: a set of regions, each with a flag and a shape on the map.
/// Packs are produced by `tools/build_packs.py` and bundled as JSON.
struct Pack: Codable, Identifiable, Hashable {
    struct Camera: Codable, Hashable {
        /// [latitude, longitude]
        let center: [Double]
        /// [latitudeDelta, longitudeDelta]
        let span: [Double]
    }

    let id: String
    let version: Int
    let title: String
    let subtitle: String?
    let category: String
    /// The pack's `NicheLevel`, which decides the purchase that unlocks it.
    let level: Int?
    let group: String?
    let country: String?
    let camera: Camera
    let ignoredWords: [String]
    /// False for packs without boundaries (e.g. historical flags): no map, no map mode.
    let hasMap: Bool?
    let disputedNote: String?
    /// Caveat about the pack's flags, e.g. when divisions have no official flags.
    let flagNote: String?
    let attribution: [String]
    let regions: [Region]

    func region(id: String) -> Region? {
        regions.first { $0.id == id }
    }

    var showsMap: Bool { hasMap ?? true }

    var nicheLevel: NicheLevel { level.flatMap(NicheLevel.init(rawValue:)) ?? .mainstream }

    var gameModes: [GameMode] {
        showsMap ? GameMode.allCases : GameMode.allCases.filter { $0 != .findOnMap }
    }

    static func == (lhs: Pack, rhs: Pack) -> Bool { lhs.id == rhs.id && lhs.version == rhs.version }
    func hash(into hasher: inout Hasher) { hasher.combine(id) }
}

struct Region: Codable, Identifiable, Hashable {
    let id: String
    let name: String
    let aliases: [String]?
    let localName: String?
    /// 1 = famous, 2 = medium, 3 = obscure.
    let difficulty: Int
    let flag: FlagSource
    /// [latitude, longitude] of a point inside the region, used for markers.
    let label: [Double]?
    /// Polygons → rings → flat [lon, lat, lon, lat, …]. The first ring of each polygon is
    /// the outer boundary; any further rings are holes.
    let polygons: [[[Double]]]
    let wikidata: String?
    let note: String?
    /// True when the region is too small to tap reliably and should get a marker dot.
    let marker: Bool?
    /// True when the region's flag can't identify it, e.g. it officially uses its parent
    /// country's flag, like another region in the same pack.
    let excludeFromQuiz: Bool?
    /// Nicheness score, 0 (everyone knows this flag) to 100 (almost nobody does).
    let niche: Double?
    /// Position among all flags in the app, from 1 = most mainstream to most niche.
    let nicheRank: Int?

    /// Whether quizzes can ask about this region's flag.
    var isQuizzable: Bool { flag.exists && !(excludeFromQuiz ?? false) }

    var showsMarker: Bool { (marker ?? false) || polygons.isEmpty }

    var labelCoordinate: CLLocationCoordinate2D? {
        guard let label, label.count == 2 else { return nil }
        return CLLocationCoordinate2D(latitude: label[0], longitude: label[1])
    }

    var allNames: [String] { [name] + (aliases ?? []) }

    var nicheLevel: NicheLevel? { niche.map(NicheLevel.init(score:)) }

    static func == (lhs: Region, rhs: Region) -> Bool { lhs.id == rhs.id }
    func hash(into hasher: inout Hasher) { hasher.combine(id) }
}

/// Where a region's flag image comes from.
enum FlagSource: Codable, Hashable {
    /// A PNG bundled in `Resources/Flags`, as "<Folder>/<PlaceName>",
    /// e.g. "Countries/AntiguaAndBarbuda" or "GermanStates/Bavaria".
    case asset(String)
    /// A file on Wikimedia Commons, e.g. "Flag of Tokyo Metropolis.svg".
    case commons(String)
    /// A Wikidata item whose "flag image" (P41) property is resolved at runtime.
    case wikidata(String)
    case none

    private enum CodingKeys: String, CodingKey { case asset, commons, wikidata }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        if let value = try container.decodeIfPresent(String.self, forKey: .asset) {
            self = .asset(value)
        } else if let value = try container.decodeIfPresent(String.self, forKey: .commons) {
            self = .commons(value)
        } else if let value = try container.decodeIfPresent(String.self, forKey: .wikidata) {
            self = .wikidata(value)
        } else {
            self = .none
        }
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        switch self {
        case .asset(let value): try container.encode(value, forKey: .asset)
        case .commons(let value): try container.encode(value, forKey: .commons)
        case .wikidata(let value): try container.encode(value, forKey: .wikidata)
        case .none: break
        }
    }

    /// False for `.none`. (Comparing with `== .none` is easy to get wrong: Swift may read it
    /// as `Optional.none`.)
    var exists: Bool {
        if case .none = self { return false }
        return true
    }

    var cacheKey: String {
        switch self {
        case .asset(let value): "asset-\(value)"
        case .commons(let value): "commons-\(value)"
        case .wikidata(let value): "wikidata-\(value)"
        case .none: "none"
        }
    }
}

/// Identifies a region within a pack. The same flag can appear in more than one pack.
struct RegionRef: Hashable, Codable, Identifiable, Sendable {
    let packID: String
    let regionID: String

    var key: String { "\(packID)/\(regionID)" }
    var id: String { key }
}
