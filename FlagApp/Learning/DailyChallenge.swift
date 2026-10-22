import Foundation

/// Ten flags a day, the same for everyone, from the world countries pack.
/// The game mode rotates daily.
enum DailyChallenge {
    static let packID = "world-countries"
    static let questionCount = 10
    static let modes: [GameMode] = [.flagToName, .nameToFlag, .typeName, .findOnMap]

    static func mode(for date: Date, calendar: Calendar = .current) -> GameMode {
        let day = DayKey.dayNumber(for: date, calendar: calendar)
        return modes[((day % modes.count) + modes.count) % modes.count]
    }

    /// A mix of difficulties: 3 famous, 4 medium and 3 obscure flags where possible.
    static func regions(from pack: Pack, on date: Date, calendar: Calendar = .current) -> [Region] {
        let day = DayKey.dayNumber(for: date, calendar: calendar)
        var rng = SeededGenerator(seed: UInt64(bitPattern: Int64(day)) &* 0x2545_F491_4F6C_DD1D)
        let pool = pack.regions.filter(\.isQuizzable).sorted { $0.id < $1.id }
        var picked: [Region] = []
        for (difficulty, count) in [(1, 3), (2, 4), (3, 3)] {
            let candidates = pool.filter { $0.difficulty == difficulty }.shuffled(using: &rng)
            picked += candidates.prefix(count)
        }
        let rest = pool.filter { !picked.contains($0) }.shuffled(using: &rng)
        picked += rest.prefix(max(0, questionCount - picked.count))
        return Array(picked.prefix(questionCount)).shuffled(using: &rng)
    }

    static func config(for date: Date, regions: [Region], calendar: Calendar = .current) -> QuizConfig {
        var config = QuizConfig()
        config.mode = mode(for: date, calendar: calendar)
        config.questionCount = regions.count
        config.retryMistakes = false
        config.isDaily = true
        config.fixedRegionIDs = regions.map(\.id)
        return config
    }
}

/// Consecutive days with at least one finished quiz or study session.
enum Streaks {
    struct Summary: Equatable {
        /// Days in the current run. Still counts yesterday's run until today ends.
        let current: Int
        let longest: Int
        let practisedToday: Bool
    }

    static func summary(activityDates: [Date], now: Date = .now, calendar: Calendar = .current) -> Summary {
        let days = Set(activityDates.map { DayKey.dayNumber(for: $0, calendar: calendar) })
        let today = DayKey.dayNumber(for: now, calendar: calendar)
        let practisedToday = days.contains(today)

        var current = 0
        var day = practisedToday ? today : today - 1
        while days.contains(day) {
            current += 1
            day -= 1
        }

        var longest = 0
        for start in days where !days.contains(start - 1) {
            var length = 1
            while days.contains(start + length) { length += 1 }
            longest = max(longest, length)
        }
        return Summary(current: current, longest: longest, practisedToday: practisedToday)
    }

    /// Whether each of the last `count` days (oldest first) had practice.
    static func recentDays(activityDates: [Date], count: Int = 7, now: Date = .now, calendar: Calendar = .current) -> [Bool] {
        let days = Set(activityDates.map { DayKey.dayNumber(for: $0, calendar: calendar) })
        let today = DayKey.dayNumber(for: now, calendar: calendar)
        return (0..<count).reversed().map { days.contains(today - $0) }
    }
}
