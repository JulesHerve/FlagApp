import Foundation
import Observation
import SwiftData

/// Runs after each finished quiz or study session: syncs it, checks achievements and
/// refreshes the daily reminders.
@MainActor
@Observable
final class ActivityCenter {
    /// Achievements earned but not yet announced.
    private(set) var pendingAnnouncements: [Achievement] = []

    @ObservationIgnored private let packStore: PackStore
    @ObservationIgnored private let sync: SyncService

    init(packStore: PackStore, sync: SyncService) {
        self.packStore = packStore
        self.sync = sync
    }

    /// Saves a finished session and runs the follow-ups.
    func record(_ result: QuizResultRecord, in context: ModelContext) {
        ProgressStore.saveResult(result, in: context)
        sync.resultSaved(result)
        checkAchievements(in: context)
        Task { await refreshReminders(in: context) }
    }

    func checkAchievements(in context: ModelContext) {
        let unlocked = Set(((try? context.fetch(FetchDescriptor<AchievementUnlock>())) ?? []).map(\.achievementID))
        let earned = Achievements.newlyEarned(stats(in: context), alreadyUnlocked: unlocked)
        guard !earned.isEmpty else { return }
        for achievement in earned {
            let unlock = AchievementUnlock(achievementID: achievement.id)
            context.insert(unlock)
            sync.achievementUnlocked(unlock)
        }
        try? context.save()
        pendingAnnouncements += earned
    }

    func dismissAnnouncement() {
        if !pendingAnnouncements.isEmpty { pendingAnnouncements.removeFirst() }
    }

    func stats(in context: ModelContext) -> AchievementStats {
        let reviews = (try? context.fetch(FetchDescriptor<ReviewRecord>())) ?? []
        let results = (try? context.fetch(FetchDescriptor<QuizResultRecord>())) ?? []
        let favourites = (try? context.fetchCount(FetchDescriptor<FavoriteFlag>())) ?? 0
        return Achievements.stats(reviews: reviews, results: results, favourites: favourites,
                                  packSizes: packStore.packSizes, niche: packStore.nicheIndex)
    }

    func refreshReminders(in context: ModelContext) async {
        let results = (try? context.fetch(FetchDescriptor<QuizResultRecord>())) ?? []
        await ReminderScheduler.reschedule(streak: Streaks.summary(activityDates: results.map(\.date)))
    }
}
