import Foundation

/// The browsable taxonomy of packs, including ones that are not built yet.
struct Catalog: Codable {
    struct Section: Codable, Identifiable {
        let id: String
        let title: String
        let symbol: String
        let packs: [Entry]
    }

    struct Entry: Codable, Identifiable, Hashable {
        let id: String
        let title: String
        let subtitle: String?
        let country: String?
        /// Bundled flag asset of `country`, e.g. "Japan", used as the pack's icon.
        let countryFlag: String?
        let regionCount: Int?
        let available: Bool
        /// The pack's nicheness score, 0-100 (see `NicheLevel`).
        let niche: Double?
        /// The pack's `NicheLevel`; levels above Mainstream need a purchase.
        let level: Int?
        /// Packs without boundaries (e.g. historical flags) have no map or map mode.
        let hasMap: Bool?

        var nicheLevel: NicheLevel { level.flatMap(NicheLevel.init(rawValue:)) ?? .mainstream }
    }

    let version: Int
    /// Number of distinct flags ranked by nicheness across all packs.
    let rankedFlags: Int?
    let sections: [Section]

    static let empty = Catalog(version: 0, rankedFlags: nil, sections: [])

    var entries: [Entry] { sections.flatMap(\.packs) }
}
