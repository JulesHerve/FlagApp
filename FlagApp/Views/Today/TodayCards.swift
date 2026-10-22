import SwiftData
import SwiftUI

/// Today's challenge, the current streak and the last week at a glance.
struct DailyChallengeCard: View {
    @Environment(PackStore.self) private var store
    @Query(sort: \QuizResultRecord.date, order: .reverse) private var results: [QuizResultRecord]
    @State private var launch: QuizLaunch?

    var body: some View {
        let now = Date.now
        let streak = Streaks.summary(activityDates: results.map(\.date), now: now)
        let week = Streaks.recentDays(activityDates: results.map(\.date), now: now)
        let today = DayKey.dayNumber(for: now)
        let done = results.first { $0.isDaily && DayKey.dayNumber(for: $0.date) == today }
        let mode = DailyChallenge.mode(for: now)

        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Daily Challenge")
                        .font(.title3.bold())
                    Label("10 flags · \(mode.title)", systemImage: mode.symbol)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                VStack(spacing: 0) {
                    Image(systemName: "flame.fill")
                        .font(.title2)
                        .foregroundStyle(streak.current > 0 ? Color.orange : Color.secondary)
                    Text("\(streak.current)")
                        .font(.headline.monospacedDigit())
                }
                .accessibilityElement(children: .combine)
                .accessibilityLabel("\(streak.current)-day streak")
            }

            HStack(spacing: 6) {
                ForEach(Array(week.enumerated()), id: \.offset) { index, practised in
                    Circle()
                        .fill(practised ? Color.orange : Color(.tertiarySystemFill))
                        .frame(width: 10, height: 10)
                        .overlay {
                            if index == week.count - 1 {
                                Circle().strokeBorder(Color.primary.opacity(0.4), lineWidth: 1)
                            }
                        }
                }
                Text(streak.practisedToday ? "Practised today" : "Practise today to keep your streak")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Practised on \(week.filter { $0 }.count) of the last 7 days")

            if let done {
                Label("Done: \(done.correct) / \(done.total). Come back tomorrow!", systemImage: "checkmark.circle.fill")
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(MapPalette.correct)
            } else {
                Button {
                    start(now: now)
                } label: {
                    Text("Play today's challenge")
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(.borderedProminent)
                .disabled(store.pack(id: DailyChallenge.packID) == nil)
            }
        }
        .padding(.vertical, 6)
        .fullScreenCover(item: $launch) { launch in
            QuizView(launch: launch, geometry: store.geometry(for: launch.pack))
        }
    }

    private func start(now: Date) {
        guard let pack = store.pack(id: DailyChallenge.packID) else { return }
        let regions = DailyChallenge.regions(from: pack, on: now)
        launch = QuizLaunch(pack: pack, config: DailyChallenge.config(for: now, regions: regions), regions: regions)
    }
}

/// The same flag the home-screen widget shows today.
struct FlagOfTheDayCard: View {
    @Environment(AppRouter.self) private var router
    @State private var flags = FlagOfTheDay.load()

    var body: some View {
        if let flag = FlagOfTheDay.flag(for: .now, from: flags) {
            Button {
                router.presentedRegion = RegionRef(packID: flag.packID, regionID: flag.regionID)
            } label: {
                HStack(spacing: 14) {
                    FlagImage(.asset(flag.asset))
                        .frame(width: 72, height: 48)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Flag of the Day")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(.secondary)
                        Text(flag.name)
                            .font(.headline)
                            .foregroundStyle(.primary)
                        Text(flag.packTitle)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    Spacer(minLength: 0)
                    Image(systemName: "chevron.right")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.tertiary)
                }
            }
            .buttonStyle(.plain)
        }
    }
}
