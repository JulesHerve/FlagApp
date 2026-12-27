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

  private static func ownImage(_ flag: FlagFact) -> String {
    "flag_" + String(flag.asset.map { $0.isASCII && ($0.isLetter || $0.isNumber) ? $0 : "_" })
  }

  static func deck(_ category: FactCategory) -> FactDeck {
    FactDeck(all, category: category) { appFlags != nil || ownImages.contains(ownImage($0)) }
  }

  static func picture(_ flag: FlagFact) -> Image? {
    if let file = appFlags?.appendingPathComponent(flag.asset + ".png"), let image = UIImage(contentsOfFile: file.path) {
      return Image(uiImage: image)
    }
    return ownImages.contains(ownImage(flag)) ? Image(ownImage(flag)) : nil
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
    flag = deck.flag(at: progress.place(on: day))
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

/// The front: the flag, its name and what it's of.
struct FactFlagSide: View {
  let flag: FlagFact

  var body: some View {
    VStack(spacing: 6) {
      picture
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .accessibilityHidden(true)
      VStack(spacing: 1) {
        Text(flag.name)
          .font(.system(size: 16, weight: .heavy))
          .tracking(-0.3)
          .lineLimit(2)
          .minimumScaleFactor(0.7)
        if !flag.of.isEmpty {
          Text(flag.of)
            .font(.system(size: 11, weight: .medium))
            .lineLimit(2)
            .minimumScaleFactor(0.85)
        }
      }
      .multilineTextAlignment(.center)
      .fixedSize(horizontal: false, vertical: true)
      .layoutPriority(1)
    }
  }

  @ViewBuilder
  private var picture: some View {
    if let image = FlagFacts.picture(flag) {
      let fitted = image.resizable().keepingFullColour().aspectRatio(contentMode: .fit)
      if flag.shaped {
        fitted.shadow(color: .black.opacity(0.25), radius: 5, y: 2)
      } else {
        fitted
          .overlay(Rectangle().stroke(Color.white, lineWidth: 1.5))
          .shadow(color: .black.opacity(0.25), radius: 5, y: 2)
      }
    }
  }
}

/// The back: the fact, as large as it fits, under the flag's name.
struct FactTextSide: View {
  let flag: FlagFact
  private static let gap: CGFloat = 6

  var body: some View {
    GeometryReader { geo in
      let name = Self.height(flag.name, size: 13, weight: .bold, width: geo.size.width)
      let below = Self.size(for: flag.fact, in: CGSize(width: geo.size.width, height: geo.size.height - name - Self.gap))
      VStack(alignment: .leading, spacing: Self.gap) {
        // On the smallest phones a long fact needs the name's room too.
        if below != nil {
          Text(flag.name).font(.system(size: 13, weight: .bold))
        }
        Text(flag.fact)
          .font(.system(size: below ?? Self.size(for: flag.fact, in: geo.size) ?? 12, weight: .semibold))
          .minimumScaleFactor(0.8)
      }
      .multilineTextAlignment(.leading)
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
  }

  /// The largest size at which the whole text fits with no word broken over two lines.
  private static func size(for text: String, in room: CGSize) -> CGFloat? {
    let words = text.split(separator: " ").map(String.init)
    return [28, 24, 20, 17, 15, 13].first { size in
      let font = UIFont.systemFont(ofSize: size, weight: .semibold)
      let widest = words.map { ($0 as NSString).size(withAttributes: [.font: font]).width }.max() ?? 0
      return widest <= room.width && height(text, size: size, weight: .semibold, width: room.width) <= room.height
    }
  }

  private static func height(_ text: String, size: CGFloat, weight: UIFont.Weight, width: CGFloat) -> CGFloat {
    let bounds = (text as NSString).boundingRect(
      with: CGSize(width: width, height: .greatestFiniteMagnitude),
      options: [.usesLineFragmentOrigin, .usesFontLeading],
      attributes: [.font: UIFont.systemFont(ofSize: size, weight: weight)],
      context: nil
    )
    return bounds.height.rounded(.up)
  }
}

struct FlagFactsView: View {
  let entry: FactEntry

  var body: some View {
    if let flag = entry.flag {
      Button(intent: TurnFlagIntent(category: entry.category)) {
        Group {
          if entry.revealed {
            FactTextSide(flag: flag)
          } else {
            FactFlagSide(flag: flag)
          }
        }
        .foregroundStyle(flag.textColour)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .transition(.opacity)
        .id("\(flag.asset) \(entry.revealed)")
      }
      .buttonStyle(.plain)
      .accessibilityHint(entry.revealed ? "Shows another flag" : "Shows a fact about this flag")
    } else {
      Text("Open Flag Hunter to load the flags.")
        .font(.caption)
        .foregroundStyle(.white)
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
    .supportedFamilies([.systemSmall])
  }
}

#Preview(as: .systemSmall) {
  FlagFactsWidget()
} timeline: {
  FactEntry(date: .now, category: .all, deck: FlagFacts.deck(.all))
}
