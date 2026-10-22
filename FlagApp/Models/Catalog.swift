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
    }

    let version: Int
    let sections: [Section]

    static let empty = Catalog(version: 0, sections: [])
}
