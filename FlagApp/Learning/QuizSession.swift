import Foundation
import Observation

/// Drives one round of a quiz. Pure game logic: no UI and no persistence. Review results
/// are reported through `onReview` so the caller can store them.
@Observable
final class QuizSession {
    struct Question: Identifiable {
        let id = UUID()
        let answer: Region
        /// Multiple-choice options (empty for typing and map modes).
        let options: [Region]
        /// A repeat of a question the player got wrong earlier in the round.
        let isRetry: Bool
    }

    enum Outcome: Equatable {
        case correct
        /// Accepted with a small typo; carries the correct spelling.
        case close(String)
        /// `given` is the option or map region picked, if any.
        case wrong(given: Region?)

        var isCorrect: Bool {
            if case .wrong = self { return false }
            return true
        }
    }

    struct LogEntry: Identifiable {
        let id = UUID()
        let region: Region
        let outcome: Outcome
        let isRetry: Bool
    }

    let pack: Pack
    let config: QuizConfig
    let startedAt: Date

    private let pool: [Region]
    private let states: [String: ReviewState]
    private let onReview: (Region, ReviewGrade) -> Void

    private(set) var questions: [Question] = []
    private(set) var index = 0
    /// Feedback for the current question once answered; `nil` while waiting for an answer.
    private(set) var outcome: Outcome?
    private(set) var log: [LogEntry] = []
    private(set) var streak = 0
    private(set) var bestStreak = 0
    private(set) var hintLevel = 0
    private(set) var isFinished = false
    private(set) var deadline: Date?

    init(
        pack: Pack,
        regions: [Region],
        config: QuizConfig,
        states: [String: ReviewState],
        now: Date = .now,
        onReview: @escaping (Region, ReviewGrade) -> Void
    ) {
        self.pack = pack
        self.config = config
        // Regions without a distinctive flag can't be asked about.
        self.pool = regions.filter(\.isQuizzable)
        self.states = states
        self.onReview = onReview
        self.startedAt = now
        if config.isSprint {
            deadline = now.addingTimeInterval(QuizConfig.sprintDuration)
        }
        questions = makeQuestions(count: config.isSprint ? nil : config.questionCount, now: now)
        isFinished = questions.isEmpty
    }

    // MARK: - State

    var current: Question? { questions.indices.contains(index) ? questions[index] : nil }

    var correctCount: Int { log.filter { !$0.isRetry && $0.outcome.isCorrect }.count }
    var answeredCount: Int { log.filter { !$0.isRetry }.count }
    var mistakes: [Region] {
        var seen = Set<String>()
        return log.filter { !$0.isRetry && !$0.outcome.isCorrect }
            .map(\.region)
            .filter { seen.insert($0.id).inserted }
    }

    /// The most niche flag answered correctly (first time, not a retry).
    var nichestCorrect: Region? {
        log.filter { !$0.isRetry && $0.outcome.isCorrect }
            .map(\.region)
            .filter { $0.niche != nil }
            .max { ($0.niche ?? 0) < ($1.niche ?? 0) }
    }

    var progress: Double {
        guard !questions.isEmpty else { return 1 }
        return Double(min(index + (outcome == nil ? 0 : 1), questions.count)) / Double(questions.count)
    }

    func timeRemaining(at now: Date = .now) -> TimeInterval? {
        deadline.map { max(0, $0.timeIntervalSince(now)) }
    }

    // MARK: - Answering

    func answer(choice: Region) {
        guard let question = current, outcome == nil else { return }
        record(question, outcome: choice.id == question.answer.id ? .correct : .wrong(given: choice),
               grade: choice.id == question.answer.id ? .good : .again)
    }

    func answer(typed text: String) {
        guard let question = current, outcome == nil else { return }
        let matcher = AnswerMatcher(ignoredWords: pack.ignoredWords)
        let otherNames = pack.regions.filter { $0.id != question.answer.id }.flatMap(\.allNames)
        switch matcher.check(text, against: question.answer.allNames, otherNames: otherNames) {
        case .exact:
            record(question, outcome: .correct, grade: hintLevel > 0 ? .hard : .good)
        case .close(let spelling):
            record(question, outcome: .close(spelling), grade: .hard)
        case .wrong:
            record(question, outcome: .wrong(given: nil), grade: .again)
        }
    }

    func answer(tapped region: Region?) {
        guard let question = current, outcome == nil else { return }
        let isCorrect = region?.id == question.answer.id
        record(question, outcome: isCorrect ? .correct : .wrong(given: region), grade: isCorrect ? .good : .again)
    }

    func giveUp() {
        guard let question = current, outcome == nil else { return }
        record(question, outcome: .wrong(given: nil), grade: .again)
    }

    /// Reveals progressively more of the answer: first letter, then letter count.
    func hint() -> String? {
        guard let name = current?.answer.name, outcome == nil else { return nil }
        hintLevel = min(hintLevel + 1, 2)
        let first = String(name.prefix(1))
        let masked = name.dropFirst().map { $0.isLetter ? "_" : String($0) }.joined(separator: " ")
        return hintLevel == 1 ? "Starts with “\(first)”" : "\(first) \(masked)"
    }

    func advance(now: Date = .now) {
        guard outcome != nil else { return }
        outcome = nil
        hintLevel = 0
        index += 1

        if config.isSprint {
            if let deadline, now >= deadline {
                isFinished = true
            } else if index >= questions.count {
                questions += makeQuestions(count: nil, now: now)
            }
        } else if index >= questions.count {
            isFinished = true
        }
    }

    /// Call periodically during a sprint to end the round when time runs out.
    func tick(now: Date = .now) {
        guard let deadline, !isFinished, now >= deadline else { return }
        isFinished = true
    }

    func finish() {
        isFinished = true
    }

    // MARK: - Private

    private func record(_ question: Question, outcome: Outcome, grade: ReviewGrade) {
        self.outcome = outcome
        log.append(LogEntry(region: question.answer, outcome: outcome, isRetry: question.isRetry))

        if outcome.isCorrect {
            streak += 1
            bestStreak = max(bestStreak, streak)
        } else {
            streak = 0
        }

        // Only first attempts count towards spaced repetition.
        if !question.isRetry {
            onReview(question.answer, grade)
        }

        if !outcome.isCorrect, config.retryMistakes, !config.isSprint, !question.isRetry {
            questions.append(makeQuestion(for: question.answer, isRetry: true))
        }
    }

    private func makeQuestions(count: Int?, now: Date) -> [Question] {
        if let ids = config.fixedRegionIDs, !config.isSprint {
            let byID = Dictionary(pool.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
            return ids.compactMap { byID[$0] }.map { makeQuestion(for: $0, isRetry: false) }
        }
        return QuestionPicker.pick(from: pool, states: states, count: count, now: now)
            .map { makeQuestion(for: $0, isRetry: false) }
    }

    private func makeQuestion(for region: Region, isRetry: Bool) -> Question {
        let options = config.mode.usesOptions
            ? QuestionPicker.options(for: region, in: pack.regions.filter(\.isQuizzable))
            : []
        return Question(answer: region, options: options, isRetry: isRetry)
    }
}
