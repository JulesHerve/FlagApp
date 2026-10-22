import Foundation

/// Every flag's nicheness score and rank, from `Packs/niche.json`, so stats can use them
/// without loading every pack.
struct NicheIndex: Decodable {
    struct Entry: Equatable {
        let score: Double
        /// 1 = most mainstream flag in the app; nil for flags that aren't quizzed.
        let rank: Int?
        var level: NicheLevel { NicheLevel(score: score) }
    }

    /// Number of ranked flags.
    let total: Int
    private let flags: [String: [Double]]

    init(total: Int, flags: [String: [Double]]) {
        self.total = total
        self.flags = flags
    }

    static let empty = NicheIndex(total: 0, flags: [:])

    /// Keyed by `RegionRef.key` ("packID/regionID").
    subscript(key: String) -> Entry? {
        guard let values = flags[key], let score = values.first else { return nil }
        let rank = values.count > 1 && values[1] > 0 ? Int(values[1]) : nil
        return Entry(score: score, rank: rank)
    }

    var keys: Dictionary<String, [Double]>.Keys { flags.keys }

    /// Whether a rank is among the `count` most niche flags.
    func isDeepCut(rank: Int, count: Int = NicheProfile.deepCutCount) -> Bool {
        rank > total - count
    }
}

/// How niche the player's knowledge is: what they know at each level, and the most niche
/// flag they know.
struct NicheProfile: Equatable {
    /// Flags known at a level before it counts as reached.
    static let threshold = 10
    /// The most niche flags in the app, whose knowers get the "Deep Cut" achievement.
    static let deepCutCount = 100

    /// Known (familiar or mastered) flags at each level.
    var known: [NicheLevel: Int] = [:]
    /// Ranked flags at each level, across all packs.
    var totals: [NicheLevel: Int] = [:]
    /// The most niche flag the player knows, as a `RegionRef.key`.
    var nichestKey: String?
    var nichestScore: Double?
    var nichestRank: Int?
    /// Known flags among the `deepCutCount` most niche.
    var deepCuts = 0

    /// The deepest level where the player knows at least `threshold` flags.
    var reached: NicheLevel? {
        NicheLevel.allCases.last { (known[$0] ?? 0) >= Self.threshold }
    }

    var title: String {
        switch reached {
        case nil: "Flag Curious"
        case .mainstream: "Mainstreamer"
        case .offTheBeatenTrack: "Wanderer"
        case .niche: "Niche Explorer"
        case .veryNiche: "Deep Diver"
        case .ultraNiche: "Ultra Nicher"
        }
    }

    var nextGoal: String? {
        let next: NicheLevel
        if let reached {
            guard let deeper = NicheLevel(rawValue: reached.rawValue + 1) else { return nil }
            next = deeper
        } else {
            next = .mainstream
        }
        let remaining = Self.threshold - (known[next] ?? 0)
        return "Know \(remaining) more \(next.title) flag\(remaining == 1 ? "" : "s") to go deeper."
    }

    /// `knownKeys` are the `RegionRef.key`s of flags at least "familiar".
    static func make(knownKeys: some Sequence<String>, index: NicheIndex) -> NicheProfile {
        var profile = NicheProfile()
        for key in index.keys {
            if let entry = index[key], entry.rank != nil {
                profile.totals[entry.level, default: 0] += 1
            }
        }
        for key in knownKeys {
            guard let entry = index[key], let rank = entry.rank else { continue }
            profile.known[entry.level, default: 0] += 1
            if index.isDeepCut(rank: rank) { profile.deepCuts += 1 }
            if rank > (profile.nichestRank ?? 0) {
                profile.nichestKey = key
                profile.nichestScore = entry.score
                profile.nichestRank = rank
            }
        }
        return profile
    }
}
