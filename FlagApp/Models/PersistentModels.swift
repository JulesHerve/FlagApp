import Foundation
import SwiftData

/// A flag the user has starred.
@Model
final class FavoriteFlag {
    @Attribute(.unique) var key: String
    var packID: String
    var regionID: String
    var createdAt: Date

    init(ref: RegionRef, createdAt: Date = .now) {
        key = ref.key
        packID = ref.packID
        regionID = ref.regionID
        self.createdAt = createdAt
    }

    var ref: RegionRef { RegionRef(packID: packID, regionID: regionID) }
}

/// Spaced-repetition state for one region of one pack.
@Model
final class ReviewRecord {
    @Attribute(.unique) var key: String
    var packID: String
    var regionID: String
    var ease: Double
    var intervalDays: Double
    var repetitions: Int
    var lapses: Int
    var due: Date
    var lastReviewed: Date?
    var correctCount: Int
    var incorrectCount: Int

    init(ref: RegionRef, now: Date = .now) {
        key = ref.key
        packID = ref.packID
        regionID = ref.regionID
        ease = ReviewState.initialEase
        intervalDays = 0
        repetitions = 0
        lapses = 0
        due = now
        lastReviewed = nil
        correctCount = 0
        incorrectCount = 0
    }

    /// A plain copy for syncing.
    var snapshot: ReviewSnapshot {
        ReviewSnapshot(packID: packID, regionID: regionID, state: state,
                       correctCount: correctCount, incorrectCount: incorrectCount)
    }

    var state: ReviewState {
        get {
            ReviewState(ease: ease, intervalDays: intervalDays, repetitions: repetitions,
                        lapses: lapses, due: due, lastReviewed: lastReviewed)
        }
        set {
            ease = newValue.ease
            intervalDays = newValue.intervalDays
            repetitions = newValue.repetitions
            lapses = newValue.lapses
            due = newValue.due
            lastReviewed = newValue.lastReviewed
        }
    }
}

/// One finished quiz or study session, for history, streaks and achievements.
@Model
final class QuizResultRecord {
    /// Stable ID used as the document ID when syncing.
    var syncID: String = UUID().uuidString
    var packID: String
    /// A `GameMode` raw value, or "study" for flashcards.
    var mode: String
    var correct: Int
    var total: Int
    var bestStreak: Int
    var date: Date
    var isDaily: Bool = false
    var isSprint: Bool = false

    init(packID: String, mode: String, correct: Int, total: Int, bestStreak: Int,
         date: Date = .now, isDaily: Bool = false, isSprint: Bool = false, syncID: String = UUID().uuidString) {
        self.syncID = syncID
        self.packID = packID
        self.mode = mode
        self.correct = correct
        self.total = total
        self.bestStreak = bestStreak
        self.date = date
        self.isDaily = isDaily
        self.isSprint = isSprint
    }

    static let studyMode = "study"
}

/// An achievement the player has earned.
@Model
final class AchievementUnlock {
    @Attribute(.unique) var achievementID: String
    var unlockedAt: Date

    init(achievementID: String, unlockedAt: Date = .now) {
        self.achievementID = achievementID
        self.unlockedAt = unlockedAt
    }
}

enum AppSchema {
    static let models: [any PersistentModel.Type] = [
        FavoriteFlag.self, ReviewRecord.self, QuizResultRecord.self, AchievementUnlock.self,
    ]
}

/// A value copy of a `ReviewRecord`, safe to pass between actors.
struct ReviewSnapshot: Sendable, Equatable {
    let packID: String
    let regionID: String
    let state: ReviewState
    let correctCount: Int
    let incorrectCount: Int

    var ref: RegionRef { RegionRef(packID: packID, regionID: regionID) }
}
