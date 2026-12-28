import Foundation

// The Flag Facts widget's data and its place in it. No SwiftUI here: the views are in
// FlagFacts.swift.

/// One flag and its fact (assets/facts.json, written by tools/widget_data.mjs).
struct FlagFact: Decodable {
  var name: String
  /// The app's name for the flag's image: "Countries/Nepal".
  let asset: String
  /// What the flag is of ("State of Brazil"); empty where the name already says it.
  var of: String
  var fact: String
  let category: FactCategory
  /// The colour field behind the flag ("RRGGBB") and whether its text is ink, not white.
  let background: String
  let inkText: Bool
  /// Not a rectangle (Nepal, pennants), so it never runs to the widget's edges.
  let shaped: Bool
  /// The picture's width over its height.
  let ratio: CGFloat
  /// The share of its height that can be trimmed, half at each end, losing only plain field.
  let spare: CGFloat

  /// The same flag with its words in the app's language, where it has them.
  var translated: FlagFact {
    guard let words = Words.translation?.facts[asset], words.count == 3 else { return self }
    var flag = self
    (flag.name, flag.of, flag.fact) = (words[0], words[1], words[2])
    return flag
  }
}

/// The kinds of flag the widget can be set to. The raw values are also in facts.json.
enum FactCategory: String, Decodable, CaseIterable {
  case all, countries, regions, historical, peoples, organisations, heads, pirates
}

/// The flags of one category, in order: one on each day, and one on for each flag you skip,
/// so none comes back before all of them have been shown.
struct FactDeck {
  let flags: [FlagFact]

  /// `available` says whether a flag's picture can be loaded. A category left with no
  /// pictures falls back to every flag that has one.
  init(_ all: [FlagFact], category: FactCategory, available: (FlagFact) -> Bool) {
    let usable = all.filter(available)
    let chosen = category == .all ? usable : usable.filter { $0.category == category }
    flags = chosen.isEmpty ? usable : chosen
  }

  func flag(at place: Int) -> FlagFact? {
    guard !flags.isEmpty else { return nil }
    return flags[((place % flags.count) + flags.count) % flags.count]
  }
}

/// How far you've got in a category, kept in the widget's own defaults (so it needs no app
/// group). Widgets set to the same category turn together.
struct FactProgress {
  let category: FactCategory
  let defaults: UserDefaults

  private var skipsKey: String { "facts.skips.\(category.rawValue)" }
  private var revealedKey: String { "facts.revealed.\(category.rawValue)" }

  func place(on day: Int) -> Int { day + defaults.integer(forKey: skipsKey) }

  /// Whether the fact is showing. It's stored as the place it was revealed at, so tomorrow's
  /// flag starts face up.
  func isRevealed(on day: Int) -> Bool {
    defaults.object(forKey: revealedKey) as? Int == place(on: day)
  }

  /// A press: from the flag to its fact, then from the fact to the next flag.
  func turn(on day: Int) {
    if isRevealed(on: day) {
      defaults.set(defaults.integer(forKey: skipsKey) + 1, forKey: skipsKey)
    } else {
      defaults.set(place(on: day), forKey: revealedKey)
    }
  }
}
