import SwiftData
import SwiftUI

/// Streaks, stats, achievements and recent activity.
struct ProgressTab: View {
    @Environment(\.modelContext) private var context
    @Environment(PackStore.self) private var store
    @Environment(ActivityCenter.self) private var activity
    @Query(sort: \QuizResultRecord.date, order: .reverse) private var results: [QuizResultRecord]
    @Query private var reviews: [ReviewRecord]
    @Query private var unlocks: [AchievementUnlock]
    @Query private var favourites: [FavoriteFlag]

    private let columns = [GridItem(.adaptive(minimum: 100), spacing: 12)]

    var body: some View {
        let streak = Streaks.summary(activityDates: results.map(\.date))
        let week = Streaks.recentDays(activityDates: results.map(\.date))
        let stats = Achievements.stats(reviews: reviews, results: results, favourites: favourites.count,
                                       packSizes: store.packSizes)
        let unlockDates = Dictionary(unlocks.map { ($0.achievementID, $0.unlockedAt) },
                                     uniquingKeysWith: { first, _ in first })

        NavigationStack {
            List {
                Section("Streak") {
                    HStack(spacing: 16) {
                        StatTile(title: "Current streak", value: "\(streak.current) 🔥")
                        StatTile(title: "Longest streak", value: "\(streak.longest)")
                    }
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
                    HStack {
                        ForEach(Array(week.enumerated()), id: \.offset) { offset, practised in
                            VStack(spacing: 4) {
                                Circle()
                                    .fill(practised ? Color.orange : Color(.tertiarySystemFill))
                                    .frame(width: 22, height: 22)
                                Text(dayLabel(daysAgo: week.count - 1 - offset))
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                            .frame(maxWidth: .infinity)
                        }
                    }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel("Practised on \(week.filter { $0 }.count) of the last 7 days")
                }

                Section("Stats") {
                    LabeledContent("Flags studied", value: "\(stats.flagsStudied)")
                    LabeledContent("Flags mastered", value: "\(stats.flagsMastered)")
                    LabeledContent("Quizzes played", value: "\(stats.quizzesPlayed)")
                    LabeledContent("Daily challenges", value: "\(stats.dailyChallenges)")
                    LabeledContent("Flashcard sessions", value: "\(stats.studySessions)")
                    LabeledContent("Best sprint", value: "\(stats.bestSprint)")
                    LabeledContent("Packs completed", value: "\(stats.packsCompleted)")
                }

                Section {
                    LazyVGrid(columns: columns, spacing: 16) {
                        ForEach(Achievements.all) { achievement in
                            AchievementBadge(achievement: achievement, stats: stats,
                                             unlockedAt: unlockDates[achievement.id])
                        }
                    }
                    .padding(.vertical, 8)
                } header: {
                    Text("Achievements · \(unlockDates.count) of \(Achievements.all.count)")
                }

                if !results.isEmpty {
                    Section("Recent activity") {
                        ForEach(results.prefix(15)) { result in
                            ActivityRow(result: result, packTitle: store.entry(id: result.packID)?.title)
                        }
                    }
                }
            }
            .navigationTitle("Progress")
            .onAppear { activity.checkAchievements(in: context) }
        }
    }

    private func dayLabel(daysAgo: Int) -> String {
        guard let date = Calendar.current.date(byAdding: .day, value: -daysAgo, to: .now) else { return "" }
        return date.formatted(.dateTime.weekday(.narrow))
    }
}

private struct AchievementBadge: View {
    let achievement: Achievement
    let stats: AchievementStats
    let unlockedAt: Date?

    var body: some View {
        let earned = unlockedAt != nil
        VStack(spacing: 6) {
            Image(systemName: achievement.symbol)
                .font(.title)
                .foregroundStyle(earned ? Color.yellow : Color.secondary)
                .frame(width: 60, height: 60)
                .background(earned ? Color.yellow.opacity(0.18) : Color(.tertiarySystemFill), in: Circle())
            Text(achievement.title)
                .font(.caption.weight(.semibold))
                .multilineTextAlignment(.center)
            Text(achievement.detail)
                .font(.caption2)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
                .lineLimit(3, reservesSpace: true)
            if let unlockedAt {
                Text(unlockedAt, format: .dateTime.day().month().year())
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            } else {
                ProgressView(value: achievement.progress(stats))
                    .tint(.yellow)
            }
        }
        .opacity(earned ? 1 : 0.75)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(achievement.title), \(earned ? "earned" : "not earned yet"). \(achievement.detail)")
    }
}

private struct ActivityRow: View {
    let result: QuizResultRecord
    let packTitle: String?

    private var modeTitle: String {
        if result.isDaily { return "Daily Challenge" }
        if result.mode == QuizResultRecord.studyMode { return "Flashcards" }
        let title = GameMode(rawValue: result.mode)?.title ?? result.mode
        return result.isSprint ? "\(title) · Sprint" : title
    }

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(packTitle ?? result.packID).font(.subheadline.weight(.medium))
                Text(modeTitle).font(.caption).foregroundStyle(.secondary)
            }
            Spacer()
            VStack(alignment: .trailing, spacing: 2) {
                Text("\(result.correct)/\(result.total)").font(.subheadline.monospacedDigit())
                Text(result.date, format: .relative(presentation: .named))
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
        }
    }
}
