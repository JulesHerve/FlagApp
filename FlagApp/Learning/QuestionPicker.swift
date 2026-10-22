import Foundation

/// Chooses which regions to ask about, favouring ones that are due for review.
enum QuestionPicker {
    static func pick<R: RandomNumberGenerator>(
        from regions: [Region],
        states: [String: ReviewState],
        count: Int?,
        now: Date = .now,
        using rng: inout R
    ) -> [Region] {
        var due: [(Region, Date)] = []
        var fresh: [Region] = []
        var later: [(Region, Date)] = []

        for region in regions {
            guard let state = states[region.id], state.lastReviewed != nil else {
                fresh.append(region)
                continue
            }
            if state.due <= now {
                due.append((region, state.due))
            } else {
                later.append((region, state.due))
            }
        }

        // Most overdue first; new regions easiest first (shuffled within each difficulty).
        let dueOrdered = due.shuffled(using: &rng).sorted { $0.1 < $1.1 }.map { $0.0 }
        let freshOrdered = fresh.shuffled(using: &rng).sorted { $0.difficulty < $1.difficulty }
        let laterOrdered = later.shuffled(using: &rng).sorted { $0.1 < $1.1 }.map { $0.0 }

        let ordered = dueOrdered + freshOrdered + laterOrdered
        let limit = min(count ?? ordered.count, ordered.count)
        return Array(ordered.prefix(limit)).shuffled(using: &rng)
    }

    static func pick(from regions: [Region], states: [String: ReviewState], count: Int?, now: Date = .now) -> [Region] {
        var rng = SystemRandomNumberGenerator()
        return pick(from: regions, states: states, count: count, now: now, using: &rng)
    }

    /// Returns `count` options including `answer`, in random order, with distinct names.
    /// Distractors of similar difficulty are preferred so obscure flags aren't trivially
    /// singled out among famous ones.
    static func options<R: RandomNumberGenerator>(
        for answer: Region,
        in pool: [Region],
        count: Int = QuizConfig.optionCount,
        using rng: inout R
    ) -> [Region] {
        let others = pool.filter { $0.id != answer.id && $0.name != answer.name }.shuffled(using: &rng)
        let similar = others.filter { abs($0.difficulty - answer.difficulty) <= 1 }
        let rest = others.filter { abs($0.difficulty - answer.difficulty) > 1 }

        var chosen: [Region] = []
        var names: Set<String> = [answer.name]
        for candidate in similar + rest where chosen.count < count - 1 {
            if names.insert(candidate.name).inserted {
                chosen.append(candidate)
            }
        }
        return (chosen + [answer]).shuffled(using: &rng)
    }

    static func options(for answer: Region, in pool: [Region], count: Int = QuizConfig.optionCount) -> [Region] {
        var rng = SystemRandomNumberGenerator()
        return options(for: answer, in: pool, count: count, using: &rng)
    }
}
