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

/// One finished quiz, for history and stats.
@Model
final class QuizResultRecord {
    var packID: String
    var mode: String
    var correct: Int
    var total: Int
    var bestStreak: Int
    var date: Date

    init(packID: String, mode: String, correct: Int, total: Int, bestStreak: Int, date: Date = .now) {
        self.packID = packID
        self.mode = mode
        self.correct = correct
        self.total = total
        self.bestStreak = bestStreak
        self.date = date
    }
}
