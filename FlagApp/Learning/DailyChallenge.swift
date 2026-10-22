import Foundation

/// Ten flags a day, the same for everyone. The week climbs the nicheness ladder, from a
/// Mainstream pack on Monday to an Ultra Niche one on "Niche Friday", then eases off over
/// the weekend. It's free whatever the pack's level: a daily taste of the deeper levels.
/// The game mode rotates daily too.
enum DailyChallenge {
    /// Used if no pack fits the day's level.
    static let fallbackPackID = "world-countries"
    static let questionCount = 10
    /// Packs with fewer flags than this are left out, so a challenge never repeats a flag.
    static let minimumFlags = 15
    static let modes: [GameMode] = [.flagToName, .nameToFlag, .typeName, .findOnMap]

    static func mode(for date: Date, calendar: Calendar = .current) -> GameMode {
        let day = DayKey.dayNumber(for: date, calendar: calendar)
        return modes[((day % modes.count) + modes.count) % modes.count]
    }

    static func level(for date: Date, calendar: Calendar = .current) -> NicheLevel {
        switch calendar.component(.weekday, from: date) {
        case 2: .mainstream // Monday
        case 3: .offTheBeatenTrack
        case 4: .niche
        case 5: .veryNiche
        case 6: .ultraNiche // Friday
        case 7: .niche // Saturday
        default: .offTheBeatenTrack // Sunday
        }
    }

    /// The day's pack: one at the day's level, picked the same way on every device.
    static func packID(for date: Date, in catalog: Catalog, calendar: Calendar = .current) -> String {
        let todaysLevel = Self.level(for: date, calendar: calendar)
        let candidates = catalog.entries
            .filter { $0.available && $0.nicheLevel == todaysLevel && ($0.regionCount ?? 0) >= minimumFlags }
            .map(\.id)
            .sorted()
        guard !candidates.isEmpty else { return fallbackPackID }
        let day = DayKey.dayNumber(for: date, calendar: calendar)
        var rng = SeededGenerator(seed: UInt64(bitPattern: Int64(day)) &* 0x9E37_79B9_7F4A_7C15)
        return candidates[Int(rng.next() % UInt64(candidates.count))]
    }

    /// A mix from the pack's best-known, middle and most niche thirds: 3, 4 and 3 flags.
    static func regions(from pack: Pack, on date: Date, calendar: Calendar = .current) -> [Region] {
        let day = DayKey.dayNumber(for: date, calendar: calendar)
        var rng = SeededGenerator(seed: UInt64(bitPattern: Int64(day)) &* 0x2545_F491_4F6C_DD1D)
        let pool = pack.regions.filter(\.isQuizzable).sorted {
            ($0.niche ?? Double($0.difficulty), $0.id) < ($1.niche ?? Double($1.difficulty), $1.id)
        }
        let third = pool.count / 3
        let bands = [pool[..<third], pool[third..<(pool.count - third)], pool[(pool.count - third)...]]
        var picked: [Region] = []
        for (band, count) in zip(bands, [3, 4, 3]) {
            picked += band.shuffled(using: &rng).prefix(count)
        }
        let rest = pool.filter { !picked.contains($0) }.shuffled(using: &rng)
        picked += rest.prefix(max(0, questionCount - picked.count))
        return Array(picked.prefix(questionCount)).shuffled(using: &rng)
    }

    static func config(for date: Date, pack: Pack, regions: [Region], calendar: Calendar = .current) -> QuizConfig {
        var config = QuizConfig()
        let todaysMode = Self.mode(for: date, calendar: calendar)
        config.mode = pack.gameModes.contains(todaysMode) ? todaysMode : .flagToName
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
