@testable import FlagApp
import XCTest

final class SpacedRepetitionTests: XCTestCase {
    private let now = Date(timeIntervalSince1970: 1_700_000_000)

    func testCorrectAnswersGrowTheInterval() {
        var state = ReviewState()
        state = SpacedRepetition.review(state, grade: .good, now: now)
        XCTAssertEqual(state.intervalDays, 1)
        XCTAssertEqual(state.repetitions, 1)

        state = SpacedRepetition.review(state, grade: .good, now: now)
        XCTAssertEqual(state.intervalDays, 3)

        state = SpacedRepetition.review(state, grade: .good, now: now)
        XCTAssertEqual(state.intervalDays, (3 * state.ease).rounded(), accuracy: 1)
        XCTAssertGreaterThan(state.intervalDays, 3)
        XCTAssertEqual(state.due, now.addingTimeInterval(state.intervalDays * 86_400))
    }

    func testWrongAnswerResetsAndComesBackSoon() {
        var state = ReviewState()
        for _ in 0..<4 { state = SpacedRepetition.review(state, grade: .good, now: now) }
        let easeBefore = state.ease

        state = SpacedRepetition.review(state, grade: .again, now: now)
        XCTAssertEqual(state.repetitions, 0)
        XCTAssertEqual(state.lapses, 1)
        XCTAssertEqual(state.intervalDays, 0)
        XCTAssertEqual(state.due, now.addingTimeInterval(SpacedRepetition.relearnDelay))
        XCTAssertLessThan(state.ease, easeBefore)
    }

    func testEaseNeverDropsBelowMinimum() {
        var state = ReviewState()
        for _ in 0..<20 { state = SpacedRepetition.review(state, grade: .again, now: now) }
        XCTAssertEqual(state.ease, ReviewState.minimumEase)
    }

    func testMasteryBuckets() {
        XCTAssertEqual(Mastery(nil), .new)
        XCTAssertEqual(Mastery(ReviewState()), .new)
        XCTAssertEqual(Mastery(ReviewState(intervalDays: 1, lastReviewed: now)), .learning)
        XCTAssertEqual(Mastery(ReviewState(intervalDays: 6, lastReviewed: now)), .familiar)
        XCTAssertEqual(Mastery(ReviewState(intervalDays: 30, lastReviewed: now)), .mastered)
    }
}
