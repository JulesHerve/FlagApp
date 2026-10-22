import Foundation
import UIKit

/// One entry in `flag-of-the-day.json`, written by tools/build_packs.py.
struct DailyFlag: Codable, Hashable {
    let name: String
    /// Bundled flag image, "<Folder>/<PlaceName>".
    let asset: String
    let packID: String
    let regionID: String
    let packTitle: String
    let note: String?
    /// Nicheness score, 0-100 (see `NicheLevel`).
    let niche: Double?
    let nicheRank: Int?

    var nicheLevel: NicheLevel? { niche.map(NicheLevel.init(score:)) }
}

/// Picks a flag for each day. Shared by the app and the widget so both show the same one.
enum FlagOfTheDay {
    static func load(bundle: Bundle = .main) -> [DailyFlag] {
        let url = bundle.url(forResource: "flag-of-the-day", withExtension: "json", subdirectory: "Packs")
            ?? bundle.url(forResource: "flag-of-the-day", withExtension: "json")
        guard let url, let data = try? Data(contentsOf: url) else { return [] }
        return (try? JSONDecoder().decode([DailyFlag].self, from: data)) ?? []
    }

    /// Walks a fixed shuffle of the list one step per day, so flags don't repeat until
    /// every one has been shown.
    static func flag(for date: Date, from flags: [DailyFlag], calendar: Calendar = .current) -> DailyFlag? {
        guard !flags.isEmpty else { return nil }
        var rng = SeededGenerator(seed: 0xF1A6)
        let order = flags.sorted { $0.asset < $1.asset }.shuffled(using: &rng)
        let day = DayKey.dayNumber(for: date, calendar: calendar)
        let index = ((day % order.count) + order.count) % order.count
        return order[index]
    }

    /// The flag image from the app or widget bundle. The widget bundles the flag folders
    /// at its root ("Countries/Japan.png"); the app keeps them under "Flags/".
    static func image(for flag: DailyFlag, bundle: Bundle = .main) -> UIImage? {
        var parts = flag.asset.split(separator: "/").map(String.init)
        guard let name = parts.popLast() else { return nil }
        let folder = parts.joined(separator: "/")
        for subdirectory in ["Flags/\(folder)", folder] {
            if let url = bundle.url(forResource: name, withExtension: "png", subdirectory: subdirectory),
               let image = UIImage(contentsOfFile: url.path) {
                return image
            }
        }
        return nil
    }

    /// Opens the flag's detail sheet in the app.
    static func url(for flag: DailyFlag) -> URL {
        var components = URLComponents()
        components.scheme = "flagapp"
        components.host = "flag"
        components.path = "/\(flag.packID)/\(flag.regionID)"
        return components.url ?? URL(string: "flagapp://flag")!
    }
}
