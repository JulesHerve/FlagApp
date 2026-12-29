import SwiftUI
import WidgetKit

// MARK: - Data

/// One flag the widget can show (assets/flags.json, written by tools/widget_data.mjs).
struct DailyFlag: Decodable {
  let name: String
  let image: String
  let place: String
  let depth: Int
  let level: String
  let rank: Int
  /// Share of ranked flags less niche than this one.
  let percentile: Int
  /// The colour field behind the flag ("RRGGBB") and whether its text is ink, not white.
  let background: String
  let inkText: Bool
  let packID: String
  let regionID: String
  /// The app's own picture ("Countries/Nepal"), for favourites: they aren't bundled with the widget.
  var asset: String?
}

private struct DailyFlagFile: Decodable {
  let flags: [DailyFlag]
}

enum DailyFlags {
  /// The flags in the order the app shows them, one a day.
  static let all: [DailyFlag] = {
    guard let url = Bundle.main.url(forResource: "flags", withExtension: "json"),
          let data = try? Data(contentsOf: url),
          let file = try? JSONDecoder().decode(DailyFlagFile.self, from: data) else { return [] }
    return file.flags
  }()

  /// Days since 1 Jan 2001 for the local calendar date: the same day number the app uses
  /// (dayNumber in src/lib/random.ts), so the widget and the app show the same flag.
  static func dayNumber(_ date: Date) -> Int {
    var local = Calendar(identifier: .gregorian)
    local.timeZone = .current
    let parts = local.dateComponents([.year, .month, .day], from: date)
    var utc = Calendar(identifier: .gregorian)
    utc.timeZone = TimeZone(identifier: "UTC")!
    guard let midnight = utc.date(from: DateComponents(year: parts.year, month: parts.month, day: parts.day)),
          let epoch = utc.date(from: DateComponents(year: 2001, month: 1, day: 1)) else { return 0 }
    return Int((midnight.timeIntervalSince(epoch) / 86_400).rounded(.down))
  }

  static func flag(for date: Date) -> DailyFlag? {
    guard !all.isEmpty else { return nil }
    let count = all.count
    return all[((dayNumber(date) % count) + count) % count]
  }
}

// MARK: - Timeline

struct FlagEntry: TimelineEntry {
  let date: Date
  let flag: DailyFlag?
}

struct FlagProvider: TimelineProvider {
  func placeholder(in context: Context) -> FlagEntry {
    FlagEntry(date: .now, flag: DailyFlags.flag(for: .now))
  }

  func getSnapshot(in context: Context, completion: @escaping (FlagEntry) -> Void) {
    completion(FlagEntry(date: .now, flag: DailyFlags.flag(for: .now)))
  }

  /// Today's flag now, then each of the next few days' at local midnight.
  func getTimeline(in context: Context, completion: @escaping (Timeline<FlagEntry>) -> Void) {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .current
    let today = calendar.startOfDay(for: .now)
    var entries = [FlagEntry(date: .now, flag: DailyFlags.flag(for: .now))]
    for offset in 1...3 {
      if let day = calendar.date(byAdding: .day, value: offset, to: today) {
        entries.append(FlagEntry(date: day, flag: DailyFlags.flag(for: day)))
      }
    }
    completion(Timeline(entries: entries, policy: .atEnd))
  }
}

// MARK: - Views

private let ink = Color(red: 0x14 / 255, green: 0x13 / 255, blue: 0x12 / 255)
private let levels = ["Known", "Regional", "Niche", "Deep cut", "Singular"]

extension Color {
  /// A colour from "RRGGBB".
  init(hex: String) {
    let value = UInt64(hex, radix: 16) ?? 0x121316
    self.init(red: Double((value >> 16) & 0xFF) / 255, green: Double((value >> 8) & 0xFF) / 255, blue: Double(value & 0xFF) / 255)
  }
}

extension DailyFlag {
  /// Its name in the app's language.
  var title: String { Words.translation?.names[image] ?? name }
  var fieldColour: Color { Color(hex: background) }
  var textColour: Color { inkText ? ink : .white }
  /// 1 (Known) to 5 (Singular): how much of the depth ladder is filled.
  var ladderSteps: Int { (levels.firstIndex(of: level) ?? 0) + 1 }
}

/// The depth ladder: five dashes, filled up to the flag's level.
struct DepthLadder: View {
  let flag: DailyFlag

  var body: some View {
    HStack(spacing: 4) {
      ForEach(0..<5, id: \.self) { step in
        Capsule()
          .fill(flag.textColour.opacity(step < flag.ladderSteps ? 1 : 0.3))
          .frame(height: 4)
      }
    }
  }
}

/// A catalogue tag with a swallowtail notch, like the app's depth tags.
struct LevelTag: View {
  @Environment(\.widgetRenderingMode) private var renderingMode
  let flag: DailyFlag

  var body: some View {
    let label = Text(Words.say(flag.level).uppercased())
      .font(.system(size: 9, weight: .heavy))
      .tracking(0.8)
      .lineLimit(1)
      .minimumScaleFactor(0.7)
      .padding(.leading, 6)
      .padding(.trailing, 10)
      .padding(.vertical, 3)
    if renderingMode.isTinted {
      // One tint: an outlined tag, so the word stays readable.
      label.background(NotchedTag().stroke(lineWidth: 1))
    } else {
      label
        .foregroundStyle(flag.inkText ? Color.white : ink)
        .background(NotchedTag().fill(flag.textColour))
    }
  }
}

struct NotchedTag: Shape {
  func path(in rect: CGRect) -> Path {
    let notch = rect.height * 0.35
    var path = Path()
    path.move(to: CGPoint(x: rect.minX, y: rect.minY))
    path.addLine(to: CGPoint(x: rect.maxX, y: rect.minY))
    path.addLine(to: CGPoint(x: rect.maxX - notch, y: rect.midY))
    path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY))
    path.addLine(to: CGPoint(x: rect.minX, y: rect.maxY))
    path.closeSubpath()
    return path
  }
}

/// The flag with a thin white frame, lifted off the colour field. Always in its real colours,
/// even on a Tinted or Clear home screen.
struct FlagPicture: View {
  let flag: DailyFlag

  var body: some View {
    (flag.asset.flatMap { FlagFacts.picture($0) } ?? Image(flag.image))
      .resizable()
      .keepingFullColour()
      .aspectRatio(contentMode: .fit)
      .overlay(Rectangle().stroke(Color.white, lineWidth: 1.5))
      .shadow(color: .black.opacity(0.25), radius: 6, y: 3)
  }
}

/// The flag's name: one line when it fits, otherwise two slightly smaller lines (the flag
/// above gives up the room).
struct FlagName: View {
  let flag: DailyFlag
  var size: CGFloat = 20

  var body: some View {
    ViewThatFits(in: .horizontal) {
      line(size).lineLimit(1).fixedSize(horizontal: true, vertical: false)
      line(size * 0.82).lineLimit(2).minimumScaleFactor(0.75).fixedSize(horizontal: false, vertical: true)
    }
  }

  private func line(_ size: CGFloat) -> some View {
    Text(flag.title)
      .font(.system(size: size, weight: .heavy))
      .tracking(-0.4)
      .foregroundStyle(flag.textColour)
  }
}

struct FlagOfTheDayView: View {
  let entry: FlagEntry

  var body: some View {
    if let flag = entry.flag {
      FlagCard(flag: flag)
    } else {
      Text(Words.say("Open Flag Hunter to load today's flag."))
        .font(.caption)
        .foregroundStyle(.white)
    }
  }
}

/// A flag on its colour field, with its name and depth: Flag of the Day and Favourite Flags.
/// Tapping it opens the flag in the app.
struct FlagCard: View {
  @Environment(\.widgetFamily) private var family
  let flag: DailyFlag

  var body: some View {
    content
      .widgetURL(URL(string: "flagapp://region?packId=\(flag.packID)&regionId=\(flag.regionID)"))
  }

  @ViewBuilder
  private var content: some View {
    switch family {
    case .systemMedium:
      // Wide: the flag and its name on the left; depth, level, ladder and stats on the right.
      HStack(alignment: .center, spacing: 16) {
        VStack(alignment: .leading, spacing: 6) {
          FlagPicture(flag: flag)
            .frame(maxWidth: .infinity, maxHeight: 100, alignment: .leading)
            .layoutPriority(0)
          Spacer(minLength: 0)
          FlagName(flag: flag, size: 20)
            .layoutPriority(1)
        }
        VStack(alignment: .leading, spacing: 4) {
          HStack {
            Text(Words.say("Depth"))
              .font(.system(size: 12, weight: .semibold))
              .lineLimit(1)
              .minimumScaleFactor(0.75)
              .foregroundStyle(flag.textColour.opacity(0.85))
            Spacer(minLength: 4)
            LevelTag(flag: flag)
          }
          Text("\(flag.depth)")
            .font(.system(size: 54, weight: .black))
            .tracking(-2)
            .foregroundStyle(flag.textColour)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
          DepthLadder(flag: flag)
          if flag.percentile > 0 {
            Text(Words.say("More niche than {n}%", ["n": "\(flag.percentile)"]))
              .font(.system(size: 11, weight: .medium))
              .foregroundStyle(flag.textColour.opacity(0.9))
              .lineLimit(1)
              .minimumScaleFactor(0.8)
          }
        }
        .frame(width: 140)
      }
    default:
      // Small: the flag, its depth ladder and its name.
      VStack(alignment: .leading, spacing: 6) {
        FlagPicture(flag: flag)
          .frame(maxWidth: .infinity, maxHeight: 92)
          .layoutPriority(0)
        Spacer(minLength: 0)
        DepthLadder(flag: flag)
          .layoutPriority(1)
        FlagName(flag: flag, size: 18)
          .layoutPriority(1)
      }
    }
  }
}

struct FlagOfTheDayWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "FlagOfTheDay", provider: FlagProvider()) { entry in
      FlagOfTheDayView(entry: entry)
        .containerBackground(for: .widget) { entry.flag.map { $0.fieldColour } ?? ink }
    }
    .configurationDisplayName("Flag of the Day")
    .description("Today's specimen from Flag Hunter: the same flag as in the app.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

#Preview(as: .systemMedium) {
  FlagOfTheDayWidget()
} timeline: {
  FlagEntry(date: .now, flag: DailyFlags.flag(for: .now))
}
