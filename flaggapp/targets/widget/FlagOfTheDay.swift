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
  let packID: String
  let regionID: String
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

private let gules = Color(red: 212 / 255, green: 55 / 255, blue: 28 / 255)

/// A catalogue tag with a swallowtail notch, like the app's depth tags.
struct DepthTag: View {
  let text: String
  var deep = false

  var body: some View {
    Text(text.uppercased())
      .font(.system(size: 9, weight: .bold, design: .monospaced))
      .tracking(0.6)
      .foregroundStyle(deep ? Color.white : Color("InkText"))
      .padding(.leading, 6)
      .padding(.trailing, 10)
      .padding(.vertical, 3)
      .background(NotchedTag().fill(deep ? gules : Color("Ink")))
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

struct FlagPicture: View {
  let flag: DailyFlag

  var body: some View {
    Image(flag.image)
      .resizable()
      .aspectRatio(contentMode: .fit)
      .clipShape(RoundedRectangle(cornerRadius: 2))
      .overlay(RoundedRectangle(cornerRadius: 2).stroke(Color.black.opacity(0.15), lineWidth: 0.5))
  }
}

struct FlagOfTheDayView: View {
  @Environment(\.widgetFamily) private var family
  let entry: FlagEntry

  var body: some View {
    if let flag = entry.flag {
      content(flag)
        .widgetURL(URL(string: "flagapp://region?packId=\(flag.packID)&regionId=\(flag.regionID)"))
    } else {
      Text("Open Niche Standard to load today's flag.")
        .font(.caption)
        .foregroundStyle(Color("Secondary"))
    }
  }

  @ViewBuilder
  private func content(_ flag: DailyFlag) -> some View {
    let deep = flag.depth >= 60
    switch family {
    case .systemMedium:
      HStack(spacing: 14) {
        FlagPicture(flag: flag)
          .frame(maxWidth: 150, maxHeight: 100)
          .padding(10)
          .background(RoundedRectangle(cornerRadius: 14).fill(Color("Specimen")))
        VStack(alignment: .leading, spacing: 4) {
          Text("FLAG OF THE DAY")
            .font(.system(size: 9, weight: .semibold, design: .monospaced))
            .tracking(0.8)
            .foregroundStyle(Color("Secondary"))
          Text(flag.name)
            .font(.system(size: 22, weight: .heavy))
            .foregroundStyle(Color("Ink"))
            .lineLimit(2)
            .minimumScaleFactor(0.7)
          Text(flag.place)
            .font(.system(size: 12))
            .foregroundStyle(Color("Secondary"))
            .lineLimit(1)
          Spacer(minLength: 2)
          DepthTag(text: "\(flag.level) · \(flag.depth)", deep: deep)
        }
        Spacer(minLength: 0)
      }
    default:
      VStack(alignment: .leading, spacing: 6) {
        HStack {
          Text(flag.rank > 0 ? String(format: "NO. %04d", flag.rank) : "TODAY")
            .font(.system(size: 9, weight: .semibold, design: .monospaced))
            .foregroundStyle(Color("Secondary"))
          Spacer()
        }
        FlagPicture(flag: flag)
          .frame(maxWidth: .infinity, maxHeight: 62)
        Spacer(minLength: 0)
        Text(flag.name)
          .font(.system(size: 15, weight: .heavy))
          .foregroundStyle(Color("Ink"))
          .lineLimit(1)
          .minimumScaleFactor(0.7)
        DepthTag(text: "\(flag.level) · \(flag.depth)", deep: deep)
      }
    }
  }
}

struct FlagOfTheDayWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "FlagOfTheDay", provider: FlagProvider()) { entry in
      FlagOfTheDayView(entry: entry)
        .containerBackground(for: .widget) { Color("$widgetBackground") }
    }
    .configurationDisplayName("Flag of the Day")
    .description("Today's specimen from Niche Standard: the same flag as in the app.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

#Preview(as: .systemMedium) {
  FlagOfTheDayWidget()
} timeline: {
  FlagEntry(date: .now, flag: DailyFlags.flag(for: .now))
}
