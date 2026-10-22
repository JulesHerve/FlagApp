import Foundation
import SwiftData

/// Told about local changes so they can be synced. Called on the main thread.
protocol ProgressObserver: AnyObject {
    func reviewRecorded(_ snapshot: ReviewSnapshot)
    func favoriteChanged(_ ref: RegionRef, isFavorite: Bool)
    func progressReset(packID: String)
}

/// Reads and writes learning progress and favourites in SwiftData.
enum ProgressStore {
    /// Set by `SyncService` while signed in.
    static weak var observer: ProgressObserver?

    static func record(_ grade: ReviewGrade, for ref: RegionRef, in context: ModelContext, now: Date = .now) {
        let record = reviewRecord(for: ref, in: context) ?? {
            let record = ReviewRecord(ref: ref, now: now)
            context.insert(record)
            return record
        }()
        record.state = SpacedRepetition.review(record.state, grade: grade, now: now)
        if grade.isCorrect {
            record.correctCount += 1
        } else {
            record.incorrectCount += 1
        }
        try? context.save()
        observer?.reviewRecorded(record.snapshot)
    }

    static func reviewRecord(for ref: RegionRef, in context: ModelContext) -> ReviewRecord? {
        let key = ref.key
        var descriptor = FetchDescriptor<ReviewRecord>(predicate: #Predicate { $0.key == key })
        descriptor.fetchLimit = 1
        return try? context.fetch(descriptor).first
    }

    /// Review state for every region of a pack the player has seen, keyed by region ID.
    static func states(forPack packID: String, in context: ModelContext) -> [String: ReviewState] {
        let descriptor = FetchDescriptor<ReviewRecord>(predicate: #Predicate { $0.packID == packID })
        let records = (try? context.fetch(descriptor)) ?? []
        return Dictionary(records.map { ($0.regionID, $0.state) }, uniquingKeysWith: { first, _ in first })
    }

    static func isFavorite(_ ref: RegionRef, in context: ModelContext) -> Bool {
        favorite(for: ref, in: context) != nil
    }

    static func toggleFavorite(_ ref: RegionRef, in context: ModelContext) {
        let isFavorite: Bool
        if let existing = favorite(for: ref, in: context) {
            context.delete(existing)
            isFavorite = false
        } else {
            context.insert(FavoriteFlag(ref: ref))
            isFavorite = true
        }
        try? context.save()
        observer?.favoriteChanged(ref, isFavorite: isFavorite)
    }

    static func resetProgress(forPack packID: String, in context: ModelContext) {
        try? context.delete(model: ReviewRecord.self, where: #Predicate { $0.packID == packID })
        try? context.save()
        observer?.progressReset(packID: packID)
    }

    /// Saves a finished quiz or study session.
    @discardableResult
    static func saveResult(_ result: QuizResultRecord, in context: ModelContext) -> QuizResultRecord {
        context.insert(result)
        try? context.save()
        return result
    }

    private static func favorite(for ref: RegionRef, in context: ModelContext) -> FavoriteFlag? {
        let key = ref.key
        var descriptor = FetchDescriptor<FavoriteFlag>(predicate: #Predicate { $0.key == key })
        descriptor.fetchLimit = 1
        return try? context.fetch(descriptor).first
    }
}
