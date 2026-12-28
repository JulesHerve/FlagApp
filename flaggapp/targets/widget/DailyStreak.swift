import SwiftUI
import WidgetKit

// MARK: - Data

/// The streak, worked out from the days you practised (written by the app, see
/// src/services/widgets.ts) so it stays right after midnight without opening the app.
struct Streak {
  /// Days in the current run; still counts yesterday's run until today ends.
  let current: Int
  let longest: Int
  let practisedToday: Bool
  /// The last seven days, oldest first.
  let week: [Bool]
  /// Weekday letters for those days.
  let weekLetters: [String]
  /// False when the app hasn't shared anything yet (or can't: no app group).
  let available: Bool

  /// "2 days to On Fire": the next streak goal, named like the app's achievements.
  var nextGoal: String? {
    let goals: [(Int, String)] = [(3, "Warming Up"), (7, "On Fire"), (14, "a {n}-day streak"), (30, "Unstoppable"),
                                  (50, "a {n}-day streak"), (100, "a {n}-day streak"), (365, "a year-long streak")]
    guard let goal = goals.first(where: { $0.0 > current }) else { return nil }
    let left = goal.0 - current
    let name = Words.say(goal.1, ["n": "\(goal.0)"])
    return Words.say(left == 1 ? "{n} day to {goal}" : "{n} days to {goal}", ["n": "\(left)", "goal": name])
  }

  /// The app group shared with the app: the same name as APP_GROUP in app.config.ts.
  static let appGroup = "group.com.julesherve.flaghunter"

  static func load(on date: Date) -> Streak {
    let defaults = UserDefaults(suiteName: appGroup)
    let stored = defaults?.string(forKey: "streakDays")
    let days = Set((stored ?? "").split(separator: ",").compactMap { Int($0) })
    let today = DailyFlags.dayNumber(date)
    let practisedToday = days.contains(today)
    var current = 0
    var day = practisedToday ? today : today - 1
    while days.contains(day) {
      current += 1
      day -= 1
    }
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .current
    let initials = Words.say("SMTWTFS").map(String.init)
    let letters = (0..<7).map { offset -> String in
      let past = calendar.date(byAdding: .day, value: offset - 6, to: date) ?? date
      return initials[calendar.component(.weekday, from: past) - 1]
    }
    return Streak(
      current: current,
      longest: max(current, defaults?.integer(forKey: "streakLongest") ?? 0),
      practisedToday: practisedToday,
      week: (0..<7).map { days.contains(today - 6 + $0) },
      weekLetters: letters,
      available: stored != nil
    )
  }
}

// MARK: - Timeline

struct StreakEntry: TimelineEntry {
  let date: Date
  let streak: Streak
}

struct StreakProvider: TimelineProvider {
  func placeholder(in context: Context) -> StreakEntry {
    StreakEntry(date: .now, streak: Streak(current: 5, longest: 12, practisedToday: true, week: [true, false, true, true, true, true, true],
                                            weekLetters: ["T", "F", "S", "S", "M", "T", "W"], available: true))
  }

  func getSnapshot(in context: Context, completion: @escaping (StreakEntry) -> Void) {
    let streak = Streak.load(on: .now)
    completion(context.isPreview && !streak.available ? placeholder(in: context) : StreakEntry(date: .now, streak: streak))
  }

  /// Now, then each of the next few midnights (when "Done" turns into "Not yet"). The app
  /// also asks for a reload whenever you practise.
  func getTimeline(in context: Context, completion: @escaping (Timeline<StreakEntry>) -> Void) {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = .current
    let today = calendar.startOfDay(for: .now)
    var entries = [StreakEntry(date: .now, streak: Streak.load(on: .now))]
    for offset in 1...3 {
      if let day = calendar.date(byAdding: .day, value: offset, to: today) {
        entries.append(StreakEntry(date: day, streak: Streak.load(on: day)))
      }
    }
    completion(Timeline(entries: entries, policy: .atEnd))
  }
}

// MARK: - Views

/// The Or colourway: the app's yellow, with Sable text.
private let flame = Color(red: 0xFF / 255, green: 0xD2 / 255, blue: 0x1E / 255)
private let streakInk = Color(red: 0x14 / 255, green: 0x13 / 255, blue: 0x12 / 255)

struct FlameBadge: View {
  @Environment(\.widgetRenderingMode) private var renderingMode
  var size: CGFloat = 30

  var body: some View {
    if renderingMode.isTinted {
      // One tint: the flame in an outlined circle, so it doesn't vanish into a filled one.
      Image(systemName: "flame.fill")
        .font(.system(size: size * 0.5, weight: .bold))
        .frame(width: size, height: size)
        .overlay(Circle().stroke(lineWidth: 1.5))
        .widgetAccentable()
    } else {
      Image(systemName: "flame.fill")
        .font(.system(size: size * 0.5, weight: .bold))
        .foregroundStyle(flame)
        .frame(width: size, height: size)
        .background(Circle().fill(streakInk))
    }
  }
}

/// "DONE" (ink tag) once you've practised today, "NOT YET" (white tag) until then.
struct StreakTag: View {
  @Environment(\.widgetRenderingMode) private var renderingMode
  let text: String
  let filled: Bool

  var body: some View {
    let label = Text(text)
      .font(.system(size: 10, weight: .heavy))
      .tracking(0.9)
      .lineLimit(1)
      .minimumScaleFactor(0.7)
      .padding(.leading, 7)
      .padding(.trailing, 11)
      .padding(.vertical, 4)
    if renderingMode.isTinted {
      label.background(NotchedTag().stroke(lineWidth: 1)).widgetAccentable(filled)
    } else {
      label
        .foregroundStyle(filled ? Color.white : streakInk)
        .background(NotchedTag().fill(filled ? streakInk : Color.white))
    }
  }
}

/// A big faded flame in the corner, behind everything (left out when iOS tints the widget).
struct FlameWatermark: View {
  @Environment(\.widgetRenderingMode) private var renderingMode

  var body: some View {
    if !renderingMode.isTinted { watermark }
  }

  private var watermark: some View {
    GeometryReader { geo in
      Image(systemName: "flame.fill")
        .resizable()
        .aspectRatio(contentMode: .fit)
        .foregroundStyle(Color.white.opacity(0.35))
        .frame(width: geo.size.height * 0.95)
        .position(x: geo.size.width - geo.size.height * 0.3, y: geo.size.height * 0.62)
    }
  }
}

struct StreakNumber: View {
  let streak: Streak
  var size: CGFloat

  var body: some View {
    Text("\(streak.current)")
      .font(.system(size: size, weight: .black))
      .tracking(-2)
      .foregroundStyle(streakInk)
      .lineLimit(1)
      .minimumScaleFactor(0.5)
  }
}

struct WeekDots: View {
  @Environment(\.widgetRenderingMode) private var renderingMode
  let streak: Streak

  var body: some View {
    let tinted = renderingMode.isTinted
    return HStack(spacing: 5) {
      ForEach(0..<7, id: \.self) { i in
        let today = i == 6
        VStack(spacing: 3) {
          ZStack {
            if streak.week[i] && tinted {
              // One tint: an outlined circle with the tick, so the tick still shows.
              Circle().stroke(lineWidth: 1.5)
              Image(systemName: "checkmark")
                .font(.system(size: 8, weight: .black))
            } else if streak.week[i] {
              Circle().fill(streakInk)
              Image(systemName: "checkmark")
                .font(.system(size: 8, weight: .black))
                .foregroundStyle(Color.white)
            } else {
              Circle().stroke(streakInk.opacity(0.6), lineWidth: 1.5)
            }
            if today {
              Circle().stroke(streakInk, lineWidth: 1.5).padding(-3)
            }
          }
          .frame(width: 15, height: 15)
          Text(streak.weekLetters[i])
            .font(.system(size: 9, weight: today ? .black : .semibold))
            .foregroundStyle(streakInk)
        }
      }
    }
  }
}

struct DailyStreakView: View {
  @Environment(\.widgetFamily) private var family
  let entry: StreakEntry

  var body: some View {
    let streak = entry.streak
    if !streak.available {
      VStack(alignment: .leading, spacing: 8) {
        FlameBadge()
        Spacer(minLength: 0)
        Text(Words.say("Open Flag Hunter to start your streak."))
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(streakInk)
      }
      .widgetURL(URL(string: "flagapp://"))
    } else {
      content(streak)
        .widgetURL(URL(string: "flagapp://"))
    }
  }

  @ViewBuilder
  private func content(_ streak: Streak) -> some View {
    switch family {
    case .systemMedium:
      HStack(alignment: .top, spacing: 14) {
        VStack(alignment: .leading, spacing: 0) {
          HStack(spacing: 8) {
            FlameBadge()
            Text(Words.say("Day streak"))
              .font(.system(size: 13, weight: .semibold))
              .foregroundStyle(streakInk)
              .lineLimit(1)
              .minimumScaleFactor(0.8)
          }
          Spacer(minLength: 0)
          StreakNumber(streak: streak, size: 66)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        VStack(alignment: .leading, spacing: 7) {
          HStack {
            Text(Words.say("Last 7 days"))
              .font(.system(size: 12, weight: .semibold))
              .lineLimit(1)
              .minimumScaleFactor(0.8)
            Spacer()
            Text("\(streak.week.filter { $0 }.count)/7")
              .font(.system(size: 12, weight: .bold))
          }
          .foregroundStyle(streakInk)
          WeekDots(streak: streak)
          if let goal = streak.nextGoal {
            Text(goal)
              .font(.system(size: 12, weight: .semibold))
              .foregroundStyle(streakInk)
              .lineLimit(1)
              .minimumScaleFactor(0.8)
          }
          Spacer(minLength: 0)
          StreakTag(text: Words.say(streak.practisedToday ? "PRACTISED TODAY" : "PRACTISE TODAY"), filled: streak.practisedToday)
        }
        .frame(width: 150)
      }
    default:
      VStack(alignment: .leading, spacing: 0) {
        HStack {
          FlameBadge()
          Spacer()
          StreakTag(text: Words.say(streak.practisedToday ? "DONE" : "NOT YET"), filled: streak.practisedToday)
        }
        Spacer(minLength: 0)
        StreakNumber(streak: streak, size: 58)
        Text(Words.say("Day streak"))
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(streakInk)
      }
    }
  }
}

struct DailyStreakWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "DailyStreak", provider: StreakProvider()) { entry in
      DailyStreakView(entry: entry)
        .containerBackground(for: .widget) {
          ZStack {
            flame
            FlameWatermark()
          }
        }
    }
    .configurationDisplayName("Daily Streak")
    .description("Your streak and the last seven days. Practise today to keep it alive.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

#Preview(as: .systemMedium) {
  DailyStreakWidget()
} timeline: {
  StreakEntry(date: .now, streak: Streak(current: 5, longest: 12, practisedToday: false, week: [false, true, true, true, true, true, false],
                                         weekLetters: ["T", "F", "S", "S", "M", "T", "W"], available: true))
}
