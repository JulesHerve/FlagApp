import SwiftUI
import WidgetKit

// Favourite Flags: Flag of the Day's card with a heart on it, for the flags you've added to your
// favourites, a new one every ten minutes. The app shares the list (src/services/widgets.ts).

// MARK: - Data

enum FavouriteFlags {
  /// Your favourites, as the app last shared them. Only those with a picture to show.
  static func load() -> [DailyFlag] {
    guard let stored = UserDefaults(suiteName: Streak.appGroup)?.string(forKey: "favouriteFlags"),
          let flags = try? JSONDecoder().decode([DailyFlag].self, from: Data(stored.utf8)) else { return [] }
    return flags.filter { FlagFacts.hasPicture($0.asset ?? "") }
  }

  static func flag(in flags: [DailyFlag], at date: Date) -> DailyFlag? {
    FavouriteOrder.place(turn: FavouriteOrder.turnNumber(date), count: flags.count).map { flags[$0] }
  }
}

// MARK: - Timeline

struct FavouriteProvider: TimelineProvider {
  /// Two hours at a time: enough to need few reloads (iOS rations them), without drawing too many
  /// pictures at once for a widget's small share of memory.
  private static let turnsAhead = 12

  func placeholder(in context: Context) -> FlagEntry {
    FlagEntry(date: .now, flag: DailyFlags.flag(for: .now))
  }

  /// In the widget gallery, before there are any favourites: today's flag, to show what it looks like.
  func getSnapshot(in context: Context, completion: @escaping (FlagEntry) -> Void) {
    let flag = FavouriteFlags.flag(in: FavouriteFlags.load(), at: .now)
    completion(FlagEntry(date: .now, flag: flag ?? (context.isPreview ? DailyFlags.flag(for: .now) : nil)))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<FlagEntry>) -> Void) {
    let flags = FavouriteFlags.load()
    let times = FavouriteOrder.times(from: .now, count: flags.count > 1 ? Self.turnsAhead : 1)
    let entries = times.map { FlagEntry(date: $0, flag: FavouriteFlags.flag(in: flags, at: $0)) }
    // With one favourite or none there's nothing to change to: the app reloads it when you add one.
    completion(Timeline(entries: entries, policy: flags.count > 1 ? .atEnd : .never))
  }
}

// MARK: - Views

private let favouriteInk = Color(red: 0x14 / 255, green: 0x13 / 255, blue: 0x12 / 255)

/// The heart in the top left corner: white on ink, so it shows on any flag.
struct FavouriteHeart: View {
  @Environment(\.widgetRenderingMode) private var renderingMode

  var body: some View {
    let heart = Image(systemName: "heart.fill")
      .font(.system(size: 10, weight: .bold))
      .frame(width: 22, height: 22)
    if renderingMode.isTinted {
      // One tint: a filled circle would hide the heart.
      heart.background(Circle().stroke(lineWidth: 1))
    } else {
      heart
        .foregroundStyle(.white)
        .background(Circle().fill(favouriteInk))
        .overlay(Circle().stroke(Color.white, lineWidth: 1.5))
    }
  }
}

struct FavouriteFlagsView: View {
  let entry: FlagEntry

  var body: some View {
    if let flag = entry.flag {
      FlagCard(flag: flag)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .topLeading) {
          FavouriteHeart()
            .offset(x: -10, y: -10)
            .accessibilityLabel(Words.say("Favourite"))
        }
    } else {
      VStack(alignment: .leading, spacing: 8) {
        FavouriteHeart()
        Text(Words.say("Add favourites in Flag Hunter to see them here."))
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(.white)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
  }
}

struct FavouriteFlagsWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "FavouriteFlags", provider: FavouriteProvider()) { entry in
      FavouriteFlagsView(entry: entry)
        .containerBackground(for: .widget) { entry.flag.map { $0.fieldColour } ?? favouriteInk }
    }
    .configurationDisplayName("Favourite Flags")
    .description("The flags in your favourites, a new one every ten minutes.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

#Preview(as: .systemSmall) {
  FavouriteFlagsWidget()
} timeline: {
  FlagEntry(date: .now, flag: DailyFlags.flag(for: .now))
  FlagEntry(date: .now, flag: nil)
}
