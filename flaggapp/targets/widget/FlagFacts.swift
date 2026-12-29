import AppIntents
import SwiftUI
import UIKit
import WidgetKit

// MARK: - Data

enum FlagFacts {
  private struct File: Decodable { let flags: [FlagFact] }

  static let all: [FlagFact] = {
    guard let url = Bundle.main.url(forResource: "facts", withExtension: "json"),
          let data = try? Data(contentsOf: url),
          let file = try? JSONDecoder().decode(File.self, from: data) else { return [] }
    return file.flags
  }()

  /// The app's own flag pictures, read from the app this widget is inside (FlagHunter.app/
  /// PlugIns/….appex), so 3,000 flags aren't bundled twice. The path is where Metro puts
  /// assets/flags in a release build. Missing in builds that load from the dev server.
  private static let appFlags: URL? = {
    let app = Bundle.main.bundleURL.deletingLastPathComponent().deletingLastPathComponent()
    let folder = app.appendingPathComponent("assets/assets/flags", isDirectory: true)
    return FileManager.default.fileExists(atPath: folder.path) ? folder : nil
  }()

  /// Pictures in the widget itself (Flag of the Day's), for when the app's aren't there.
  private static let ownImages = Set(DailyFlags.all.map(\.image))

  private static func ownImage(_ asset: String) -> String {
    "flag_" + String(asset.map { $0.isASCII && ($0.isLetter || $0.isNumber) ? $0 : "_" })
  }

  static func deck(_ category: FactCategory) -> FactDeck {
    FactDeck(all, category: category) { hasPicture($0.asset) }
  }

  static func hasPicture(_ asset: String) -> Bool {
    appFlags != nil || ownImages.contains(ownImage(asset))
  }

  static func picture(_ asset: String) -> Image? {
    if let file = appFlags?.appendingPathComponent(asset + ".png"), let image = UIImage(contentsOfFile: file.path) {
      return Image(uiImage: image)
    }
    return ownImages.contains(ownImage(asset)) ? Image(ownImage(asset)) : nil
  }

  static func progress(_ category: FactCategory) -> FactProgress {
    FactProgress(category: category, defaults: .standard)
  }
}

// MARK: - Settings and the press

extension FactCategory: AppEnum {
  static let typeDisplayRepresentation: TypeDisplayRepresentation = "Category"
  static let caseDisplayRepresentations: [FactCategory: DisplayRepresentation] = [
    .all: "All flags",
    .countries: "Countries",
    .regions: "Regions and cities",
    .historical: "Historical",
    .peoples: "Peoples and disputed",
    .organisations: "Organisations",
    .heads: "Heads of state",
    .pirates: "Pirates and micronations",
  ]
}

/// Long-press → Edit Widget.
struct FlagFactsSettings: WidgetConfigurationIntent {
  static let title: LocalizedStringResource = "Flag Facts"
  static let description = IntentDescription("Choose which flags to see.")

  @Parameter(title: "Category", default: .all)
  var category: FactCategory
}

/// A press on the widget. iOS reloads the widget when it finishes.
struct TurnFlagIntent: AppIntent {
  static let title: LocalizedStringResource = "Turn the flag"
  static let isDiscoverable = false

  @Parameter(title: "Category")
  var category: FactCategory

  init() {}

  init(category: FactCategory) {
    self.category = category
  }

  func perform() async throws -> some IntentResult {
    FlagFacts.progress(category).turn(on: DailyFlags.dayNumber(.now))
    return .result()
  }
}

// MARK: - Timeline

struct FactEntry: TimelineEntry {
  let date: Date
  let category: FactCategory
  let flag: FlagFact?
  let revealed: Bool

  init(date: Date, category: FactCategory, deck: FactDeck) {
    let progress = FlagFacts.progress(category)
    let day = DailyFlags.dayNumber(date)
    self.date = date
    self.category = category
    flag = deck.flag(at: progress.place(on: day))?.translated
    revealed = progress.isRevealed(on: day)
  }
}

struct FactProvider: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> FactEntry {
    FactEntry(date: .now, category: .all, deck: FlagFacts.deck(.all))
  }

  func snapshot(for settings: FlagFactsSettings, in context: Context) async -> FactEntry {
    FactEntry(date: .now, category: settings.category, deck: FlagFacts.deck(settings.category))
  }

  /// Now, then a new flag at each of the next few local midnights.
  func timeline(for settings: FlagFactsSettings, in context: Context) async -> Timeline<FactEntry> {
    let deck = FlagFacts.deck(settings.category)
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .current
    let today = calendar.startOfDay(for: .now)
    let midnights = (1...3).compactMap { calendar.date(byAdding: .day, value: $0, to: today) }
    let entries = ([.now] + midnights).map { FactEntry(date: $0, category: settings.category, deck: deck) }
    return Timeline(entries: entries, policy: .atEnd)
  }
}

// MARK: - Views

private let factInk = Color(red: 0x14 / 255, green: 0x13 / 255, blue: 0x12 / 255)

extension FlagFact {
  var fieldColour: Color { Color(hex: background) }
  var textColour: Color { inkText ? factInk : .white }
}

extension FactLayout {
  /// Laid out with the system font, as `FactWords` draws it.
  init(_ flag: FlagFact, revealed: Bool, in size: CGSize) {
    self = .make(flag, revealed: revealed, in: size) { text, fontSize, weight, width in
      let font = UIFont.systemFont(ofSize: fontSize, weight: weight.uiKit)
      // Words can break after a hyphen or a dash, and at a soft hyphen (which then shows as one).
      let pieces = text.replacingOccurrences(of: "\u{AD}", with: "-").replacingOccurrences(of: "-", with: "- ")
        .replacingOccurrences(of: "–", with: "– ").split(separator: " ")
      let widest = pieces.map { ceil((String($0) as NSString).size(withAttributes: [.font: font]).width) }.max() ?? 0
      if widest > width { return nil }
      let bounds = (text as NSString).boundingRect(
        with: CGSize(width: width, height: .greatestFiniteMagnitude),
        options: [.usesLineFragmentOrigin, .usesFontLeading],
        attributes: [.font: font],
        context: nil
      )
      return ceil(bounds.height)
    }
  }
}

extension FactLayout.Weight {
  var uiKit: UIFont.Weight {
    switch self {
    case .regular: .regular
    case .semibold: .semibold
    case .bold: .bold
    }
  }

  var swiftUI: Font.Weight {
    switch self {
    case .regular: .regular
    case .semibold: .semibold
    case .bold: .bold
    }
  }
}

private extension View {
  /// Puts a view at a place in the widget, from its top left corner.
  func placed(_ frame: CGRect) -> some View {
    self.frame(width: frame.width, height: frame.height, alignment: .topLeading)
      .offset(x: frame.minX, y: frame.minY)
  }
}

struct FactWords: View {
  let words: FactLayout.Words

  var body: some View {
    Text(words.text)
      .font(.system(size: words.size, weight: words.weight.swiftUI))
      .multilineTextAlignment(.leading)
      .minimumScaleFactor(0.85)
      .placed(words.frame)
  }
}

/// One side of the widget: the flag and its name, or the fact. FactLayout says where it all goes.
struct FactSide: View {
  let flag: FlagFact
  let revealed: Bool

  var body: some View {
    GeometryReader { geo in
      let layout = FactLayout(flag, revealed: revealed, in: geo.size)
      ZStack(alignment: .topLeading) {
        if let image = FlagFacts.picture(flag.asset), layout.flag.width > 0 {
          image.resizable().keepingFullColour()
            .aspectRatio(contentMode: .fill)
            .frame(width: layout.flag.width, height: layout.flag.height)
            .clipped()
            .offset(x: layout.flag.minX, y: layout.flag.minY)
            .accessibilityHidden(true)
        }
        FactWords(words: layout.name)
        if let of = layout.of { FactWords(words: of) }
        if let fact = layout.fact { FactWords(words: fact) }
      }
      .frame(width: geo.size.width, height: geo.size.height, alignment: .topLeading)
    }
  }
}

struct FlagFactsView: View {
  let entry: FactEntry

  var body: some View {
    if let flag = entry.flag {
      Button(intent: TurnFlagIntent(category: entry.category)) {
        FactSide(flag: flag, revealed: entry.revealed)
          .foregroundStyle(flag.textColour)
          .contentShape(Rectangle())
          .transition(.opacity)
          .id("\(flag.asset) \(entry.revealed)")
      }
      .buttonStyle(.plain)
      .accessibilityHint(Words.say(entry.revealed ? "Shows another flag" : "Shows a fact about this flag"))
    } else {
      Text(Words.say("Open Flag Hunter to load the flags."))
        .font(.caption)
        .foregroundStyle(.white)
        .padding()
    }
  }
}

struct FlagFactsWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(kind: "FlagFacts", intent: FlagFactsSettings.self, provider: FactProvider()) { entry in
      FlagFactsView(entry: entry)
        .containerBackground(for: .widget) { entry.flag.map { $0.fieldColour } ?? factInk }
    }
    .configurationDisplayName("Flag Facts")
    .description("A new flag every day. Tap it for a fact, and again for another flag.")
    .supportedFamilies([.systemSmall, .systemMedium])
    // The flag runs to the widget's edges; FactLayout keeps the words inside them.
    .contentMarginsDisabled()
  }
}

#Preview(as: .systemMedium) {
  FlagFactsWidget()
} timeline: {
  FactEntry(date: .now, category: .all, deck: FlagFacts.deck(.all))
}

#Preview(as: .systemSmall) {
  FlagFactsWidget()
} timeline: {
  FactEntry(date: .now, category: .all, deck: FlagFacts.deck(.all))
}
