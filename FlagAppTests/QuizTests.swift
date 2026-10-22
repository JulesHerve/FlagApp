@testable import FlagApp
import XCTest

final class QuestionPickerTests: XCTestCase {
    private let now = Date(timeIntervalSince1970: 1_700_000_000)

    func testDueRegionsComeBeforeNewAndNewBeforeLater() {
        let regions = ["A", "B", "C", "D"].map { makeRegion($0) }
        let states: [String: ReviewState] = [
            "A": ReviewState(due: now.addingTimeInterval(86_400), lastReviewed: now),   // later
            "B": ReviewState(due: now.addingTimeInterval(-60), lastReviewed: now),      // due
        ]
        var rng = SeededGenerator(seed: 1)
        let picked = QuestionPicker.pick(from: regions, states: states, count: 2, now: now, using: &rng)
        XCTAssertEqual(picked.count, 2)
        XCTAssertTrue(picked.contains { $0.id == "B" })
        XCTAssertFalse(picked.contains { $0.id == "A" }, "Not-yet-due regions should come last")
    }

    func testNewRegionsAreEasiestFirst() {
        let regions = [makeRegion("HARD", difficulty: 3), makeRegion("EASY", difficulty: 1), makeRegion("MID", difficulty: 2)]
        var rng = SeededGenerator(seed: 7)
        let picked = QuestionPicker.pick(from: regions, states: [:], count: 1, now: now, using: &rng)
        XCTAssertEqual(picked.map(\.id), ["EASY"])
    }

    func testNilCountReturnsEverything() {
        let regions = (0..<30).map { makeRegion("R\($0)") }
        var rng = SeededGenerator(seed: 3)
        XCTAssertEqual(QuestionPicker.pick(from: regions, states: [:], count: nil, now: now, using: &rng).count, 30)
    }

    func testOptionsContainAnswerAndAreDistinct() {
        let regions = (0..<10).map { makeRegion("R\($0)") }
        var rng = SeededGenerator(seed: 42)
        for answer in regions {
            let options = QuestionPicker.options(for: answer, in: regions, count: 4, using: &rng)
            XCTAssertEqual(options.count, 4)
            XCTAssertTrue(options.contains(answer))
            XCTAssertEqual(Set(options.map(\.name)).count, 4)
        }
    }

    func testOptionsWithSmallPool() {
        let regions = [makeRegion("A"), makeRegion("B")]
        var rng = SeededGenerator(seed: 5)
        let options = QuestionPicker.options(for: regions[0], in: regions, count: 4, using: &rng)
        XCTAssertEqual(Set(options.map(\.id)), ["A", "B"])
    }
}

final class QuizSessionTests: XCTestCase {
    private let regions = ["France", "Germany", "Italy", "Spain", "Portugal"].map { makeRegion($0) }

    private func makeSession(_ config: QuizConfig, reviews: @escaping (Region, ReviewGrade) -> Void = { _, _ in }) -> QuizSession {
        QuizSession(pack: makePack(regions: regions), regions: regions, config: config, states: [:], onReview: reviews)
    }

    func testCorrectChoiceScoresAndReviewsAsGood() {
        var graded: [ReviewGrade] = []
        let session = makeSession(QuizConfig(mode: .flagToName, questionCount: 3)) { graded.append($1) }
        let question = try! XCTUnwrap(session.current)

        XCTAssertEqual(question.options.count, 4)
        session.answer(choice: question.answer)
        XCTAssertEqual(session.outcome, .correct)
        XCTAssertEqual(session.correctCount, 1)
        XCTAssertEqual(session.streak, 1)
        XCTAssertEqual(graded, [.good])
    }

    func testWrongAnswerIsRetriedButOnlyFirstAttemptCounts() {
        var graded: [ReviewGrade] = []
        let session = makeSession(QuizConfig(mode: .typeName, questionCount: 1)) { graded.append($1) }
        let answer = session.current!.answer

        session.answer(typed: "Atlantis")
        XCTAssertEqual(session.outcome, .wrong(given: nil))
        session.advance()
        XCTAssertFalse(session.isFinished)
        XCTAssertTrue(session.current!.isRetry)
        XCTAssertEqual(session.current!.answer, answer)

        session.answer(typed: answer.name)
        session.advance()
        XCTAssertTrue(session.isFinished)
        XCTAssertEqual(session.correctCount, 0)
        XCTAssertEqual(session.answeredCount, 1)
        XCTAssertEqual(graded, [.again])
        XCTAssertEqual(session.mistakes, [answer])
    }

    func testTypoIsCloseAndGradedHard() {
        var graded: [ReviewGrade] = []
        let session = makeSession(QuizConfig(mode: .typeName, questionCount: 5)) { graded.append($1) }
        while let question = session.current, question.answer.name.count < 6 {
            session.giveUp()
            session.advance()
        }
        let answer = try! XCTUnwrap(session.current?.answer)
        graded.removeAll()

        session.answer(typed: String(answer.name.dropLast()))
        XCTAssertEqual(session.outcome, .close(answer.name))
        XCTAssertEqual(graded, [.hard])
    }

    func testMapTap() {
        let session = makeSession(QuizConfig(mode: .findOnMap, questionCount: 2))
        let answer = session.current!.answer
        XCTAssertTrue(session.current!.options.isEmpty)

        let wrong = regions.first { $0 != answer }!
        session.answer(tapped: wrong)
        XCTAssertEqual(session.outcome, .wrong(given: wrong))
        XCTAssertEqual(session.streak, 0)
    }

    func testSprintEndsAtDeadlineAndRefillsQuestions() {
        let start = Date()
        let session = QuizSession(
            pack: makePack(regions: regions), regions: regions,
            config: QuizConfig(mode: .flagToName, isSprint: true), states: [:], now: start
        ) { _, _ in }

        for _ in 0..<12 {
            session.answer(choice: session.current!.answer)
            session.advance(now: start.addingTimeInterval(1))
        }
        XCTAssertFalse(session.isFinished)
        XCTAssertGreaterThanOrEqual(session.questions.count, 12)

        session.tick(now: start.addingTimeInterval(QuizConfig.sprintDuration + 1))
        XCTAssertTrue(session.isFinished)
        XCTAssertEqual(session.correctCount, 12)
    }
}
