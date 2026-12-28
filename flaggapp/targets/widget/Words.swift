import Foundation

/// The widgets' words in the app's language. They're written in English here, and English is the
/// key, as in the app: `Words.say("Day streak")`. The translations are in assets/words-<language>.json,
/// written by tools/build_languages.py. (The names iOS shows itself, in the widget gallery and under
/// Edit Widget, follow the phone's language instead and are in Localizable.xcstrings.)
enum Words {
  struct Translation: Decodable {
    /// English → translation.
    let words: [String: String]
    /// Flag of the Day's names, by picture.
    let names: [String: String]
    /// Flag Facts' [name, what it's of, fact], by picture.
    let facts: [String: [String]]
  }

  private static let french = load("fr")
  private static let spanish = load("es")
  private static let german = load("de")
  private static let portuguese = load("pt")

  private static func load(_ language: String) -> Translation? {
    guard let url = Bundle.main.url(forResource: "words-\(language)", withExtension: "json"),
          let data = try? Data(contentsOf: url) else { return nil }
    return try? JSONDecoder().decode(Translation.self, from: data)
  }

  /// The language chosen in the app, which shares it through the app group
  /// (src/services/widgets.ts). Until it has, the first of the phone's that the app is in.
  static var language: String {
    if let chosen = UserDefaults(suiteName: Streak.appGroup)?.string(forKey: "language") { return chosen }
    let phone = Locale.preferredLanguages.map { String($0.split(separator: "-").first ?? "") }
    return phone.first { ["en", "fr", "es", "de", "pt"].contains($0) } ?? "en"
  }

  /// Nil for English.
  static var translation: Translation? {
    switch language {
    case "fr": return french
    case "es": return spanish
    case "de": return german
    case "pt": return portuguese
    default: return nil
    }
  }

  /// `english` in the app's language, with its {placeholders} filled in.
  static func say(_ english: String, _ values: [String: String] = [:]) -> String {
    var text = translation?.words[english] ?? english
    for (name, value) in values { text = text.replacingOccurrences(of: "{\(name)}", with: value) }
    return text
  }
}
