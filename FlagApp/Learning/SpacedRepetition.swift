import Foundation

/// How well the learner answered, mapped onto SM-2 quality scores.
enum ReviewGrade: Int, Codable {
    /// Wrong answer.
    case again = 1
    /// Right, but with a hint or a near-miss spelling.
    case hard = 3
    /// Right.
    case good = 4
    /// Right, quickly and without hesitation.
    case easy = 5

    var isCorrect: Bool { self != .again }
}

struct ReviewState: Equatable, Sendable {
    static let initialEase = 2.5
    static let minimumEase = 1.3

    var ease = ReviewState.initialEase
    var intervalDays = 0.0
    var repetitions = 0
    var lapses = 0
    var due = Date.distantPast
    var lastReviewed: Date?
}

/// A small SM-2 implementation (the algorithm behind classic Anki/SuperMemo).
enum SpacedRepetition {
    /// Wrong answers come back after this long, so they reappear in the next session.
    static let relearnDelay: TimeInterval = 10 * 60

    static func review(_ state: ReviewState, grade: ReviewGrade, now: Date = .now) -> ReviewState {
        var next = state
        let quality = Double(grade.rawValue)
        next.lastReviewed = now

        if grade.isCorrect {
            switch next.repetitions {
            case 0: next.intervalDays = 1
            case 1: next.intervalDays = grade == .easy ? 4 : 3
            default: next.intervalDays = (next.intervalDays * next.ease).rounded()
            }
            if grade == .hard {
                next.intervalDays = max(1, (next.intervalDays * 0.6).rounded())
            }
            next.repetitions += 1
            next.due = now.addingTimeInterval(next.intervalDays * 86_400)
        } else {
            next.repetitions = 0
            next.lapses += 1
            next.intervalDays = 0
            next.due = now.addingTimeInterval(relearnDelay)
        }

        let delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)
        next.ease = max(ReviewState.minimumEase, next.ease + delta)
        return next
    }
}

/// A coarse bucket used to colour the map and summarise progress.
enum Mastery: Int, CaseIterable, Comparable {
    case new, learning, familiar, mastered

    init(_ state: ReviewState?) {
        guard let state, state.lastReviewed != nil else {
            self = .new
            return
        }
        switch state.intervalDays {
        case 21...: self = .mastered
        case 3...: self = .familiar
        default: self = .learning
        }
    }

    var title: String {
        switch self {
        case .new: "New"
        case .learning: "Learning"
        case .familiar: "Familiar"
        case .mastered: "Mastered"
        }
    }

    static func < (lhs: Mastery, rhs: Mastery) -> Bool { lhs.rawValue < rhs.rawValue }
}
