import SwiftUI

/// How niche a pack or flag is. Every flag has a nicheness score from 0 (everyone has seen
/// it) to 100 (almost nobody has), set by `tools/nicheness.json`; the score's band is its
/// level. Packs are sold by level: the deeper the level, the more niche its flags.
enum NicheLevel: Int, CaseIterable, Identifiable, Comparable, Codable, Sendable {
    case mainstream = 1
    case offTheBeatenTrack
    case niche
    case veryNiche
    case ultraNiche

    /// Builds the level of a score; must match `LEVEL_FLOORS` in tools/build_packs.py.
    init(score: Double) {
        self = Self.allCases.last { score >= $0.floor } ?? .mainstream
    }

    var id: Int { rawValue }

    /// Lowest score in this level.
    var floor: Double { Double(rawValue - 1) * 20 }

    var title: String {
        switch self {
        case .mainstream: "Mainstream"
        case .offTheBeatenTrack: "Off the Beaten Track"
        case .niche: "Niche"
        case .veryNiche: "Very Niche"
        case .ultraNiche: "Ultra Niche"
        }
    }

    var tagline: String {
        switch self {
        case .mainstream: "Flags everyone has seen."
        case .offTheBeatenTrack: "Territories, famous states and flags from history."
        case .niche: "Provinces and regions most people couldn't name."
        case .veryNiche: "Deep cuts for true flag fans."
        case .ultraNiche: "Municipalities and micro-states. Almost nobody knows these."
        }
    }

    var symbol: String {
        switch self {
        case .mainstream: "person.3.fill"
        case .offTheBeatenTrack: "figure.hiking"
        case .niche: "binoculars.fill"
        case .veryNiche: "magnifyingglass"
        case .ultraNiche: "sparkle.magnifyingglass"
        }
    }

    /// A sequential scale (teal → magenta) that also darkens, so levels read by lightness.
    var color: Color {
        switch self {
        case .mainstream: Color(red: 0.16, green: 0.62, blue: 0.56)
        case .offTheBeatenTrack: Color(red: 0.20, green: 0.50, blue: 0.78)
        case .niche: Color(red: 0.36, green: 0.36, blue: 0.80)
        case .veryNiche: Color(red: 0.52, green: 0.26, blue: 0.72)
        case .ultraNiche: Color(red: 0.68, green: 0.16, blue: 0.48)
        }
    }

    static func < (lhs: Self, rhs: Self) -> Bool { lhs.rawValue < rhs.rawValue }
}
