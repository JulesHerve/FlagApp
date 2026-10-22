import Foundation

enum GameMode: String, CaseIterable, Identifiable, Codable {
    /// See a flag, pick its name from four options.
    case flagToName
    /// See a name, pick its flag from four options.
    case nameToFlag
    /// See a flag, type its name.
    case typeName
    /// See a flag, tap the region on the map.
    case findOnMap

    var id: String { rawValue }

    var title: String {
        switch self {
        case .flagToName: "Name the Flag"
        case .nameToFlag: "Pick the Flag"
        case .typeName: "Type the Name"
        case .findOnMap: "Find on Map"
        }
    }

    var subtitle: String {
        switch self {
        case .flagToName: "Multiple choice: flag → name"
        case .nameToFlag: "Multiple choice: name → flag"
        case .typeName: "Spell it out, typos forgiven"
        case .findOnMap: "Tap where the flag belongs"
        }
    }

    var symbol: String {
        switch self {
        case .flagToName: "flag.fill"
        case .nameToFlag: "square.grid.2x2.fill"
        case .typeName: "keyboard.fill"
        case .findOnMap: "map.fill"
        }
    }

    var usesOptions: Bool { self == .flagToName || self == .nameToFlag }
}

struct QuizConfig: Hashable {
    var mode: GameMode = .flagToName
    /// `nil` means every region in the pack.
    var questionCount: Int? = 10
    /// A 60-second sprint: answer as many as you can.
    var isSprint = false
    var favoritesOnly = false
    /// Wrong answers are asked again at the end of the round.
    var retryMistakes = true
    /// Ask exactly these regions, in this order (used by the daily challenge).
    var fixedRegionIDs: [String]?
    var isDaily = false

    static let sprintDuration: TimeInterval = 60
    static let optionCount = 4
}
