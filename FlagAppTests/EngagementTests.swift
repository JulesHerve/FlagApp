@testable import FlagApp
import XCTest

final class StreakTests: XCTestCase {
    private var calendar: Calendar = {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "Europe/London")!
        return calendar
    }()

    private func day(_ offset: Int, hour: Int = 12, from now: Date) -> Date {
        calendar.date(byAdding: .day, value: offset, to: calendar.date(bySettingHour: hour, minute: 0, second: 0, of: now)!)!
    }

    func testCurrentStreakCountsBackFromToday() {
        let now = Date(timeIntervalSince1970: 1_790_000_000)
        let dates = [day(0, from: now), day(-1, from: now), day(-2, hour: 23, from: now), day(-5, from: now)]
        let summary = Streaks.summary(activityDates: dates, now: now, calendar: calendar)
        XCTAssertEqual(summary.current, 3)
        XCTAssertTrue(summary.practisedToday)
        XCTAssertEqual(summary.longest, 3)
    }

    func testStreakSurvivesUntilTheEndOfToday() {
        let now = Date(timeIntervalSince1970: 1_790_000_000)
        let summary = Streaks.summary(activityDates: [day(-1, from: now), day(-2, from: now)], now: now, calendar: calendar)
        XCTAssertEqual(summary.current, 2)
        XCTAssertFalse(summary.practisedToday)
    }

    func testMissedDayBreaksTheStreak() {
        let now = Date(timeIntervalSince1970: 1_790_000_000)
        let summary = Streaks.summary(activityDates: [day(-2, from: now), day(-3, from: now)], now: now, calendar: calendar)
        XCTAssertEqual(summary.current, 0)
        XCTAssertEqual(summary.longest, 2)
    }

    func testRecentDays() {
        let now = Date(timeIntervalSince1970: 1_790_000_000)
        let week = Streaks.recentDays(activityDates: [day(0, from: now), day(-6, from: now)], now: now, calendar: calendar)
        XCTAssertEqual(week, [true, false, false, false, false, false, true])
    }
}

final class DailyChallengeTests: XCTestCase {
    private let store = PackStore()

    func testSameDaySameFlagsDifferentDayDifferentFlags() throws {
        let pack = try XCTUnwrap(store.pack(id: DailyChallenge.packID))
        let monday = Date(timeIntervalSince1970: 1_790_000_000)
        let first = DailyChallenge.regions(from: pack, on: monday).map(\.id)
        XCTAssertEqual(first.count, DailyChallenge.questionCount)
        XCTAssertEqual(Set(first).count, first.count)
        XCTAssertEqual(first, DailyChallenge.regions(from: pack, on: monday.addingTimeInterval(3600)).map(\.id))
        XCTAssertNotEqual(first, DailyChallenge.regions(from: pack, on: monday.addingTimeInterval(86_400)).map(\.id))
    }

    func testModesRotate() {
        let start = Date(timeIntervalSince1970: 1_790_000_000)
        let modes = (0..<4).map { DailyChallenge.mode(for: start.addingTimeInterval(Double($0) * 86_400)) }
        XCTAssertEqual(Set(modes), Set(DailyChallenge.modes))
    }

    func testSessionAsksExactlyTheChosenFlagsInOrder() throws {
        let pack = try XCTUnwrap(store.pack(id: DailyChallenge.packID))
        let now = Date(timeIntervalSince1970: 1_790_000_000)
        let regions = DailyChallenge.regions(from: pack, on: now)
        let session = QuizSession(pack: pack, regions: pack.regions,
                                  config: DailyChallenge.config(for: now, regions: regions), states: [:]) { _, _ in }
        XCTAssertEqual(session.questions.map(\.answer.id), regions.map(\.id))
        session.giveUp()
        session.advance()
        XCTAssertEqual(session.questions.count, regions.count, "No retries in the daily challenge")
    }
}

final class FlagOfTheDayTests: XCTestCase {
    func testFlagOfTheDayIsStableAndBundled() throws {
        let flags = FlagOfTheDay.load()
        XCTAssertGreaterThan(flags.count, 200)
        let date = Date(timeIntervalSince1970: 1_790_000_000)
        let flag = try XCTUnwrap(FlagOfTheDay.flag(for: date, from: flags))
        XCTAssertEqual(flag, FlagOfTheDay.flag(for: date.addingTimeInterval(60), from: flags))
        XCTAssertNotEqual(flag, FlagOfTheDay.flag(for: date.addingTimeInterval(86_400), from: flags))
        XCTAssertNotNil(FlagOfTheDay.image(for: flag))
        XCTAssertEqual(FlagOfTheDay.url(for: flag).absoluteString, "flagapp://flag/\(flag.packID)/\(flag.regionID)")
    }

    func testEveryFlagIsShownBeforeAnyRepeats() {
        let flags = FlagOfTheDay.load()
        let start = Date(timeIntervalSince1970: 1_790_000_000)
        let shown = (0..<flags.count).compactMap {
            FlagOfTheDay.flag(for: start.addingTimeInterval(Double($0) * 86_400), from: flags)?.asset
        }
        XCTAssertEqual(Set(shown).count, flags.count)
    }

    @MainActor
    func testRouterOpensWidgetLinks() {
        let router = AppRouter()
        XCTAssertTrue(router.handle(URL(string: "flagapp://flag/world-countries/JP")!))
        XCTAssertEqual(router.presentedRegion, RegionRef(packID: "world-countries", regionID: "JP"))
        XCTAssertFalse(router.handle(URL(string: "com.googleusercontent.apps.123:/oauth")!))
    }
}

final class AchievementTests: XCTestCase {
    func testStatsAndUnlocks() {
        let now = Date(timeIntervalSince1970: 1_790_000_000)
        let results = [
            QuizResultRecord(packID: "a", mode: GameMode.typeName.rawValue, correct: 10, total: 10, bestStreak: 10, date: now),
            QuizResultRecord(packID: "b", mode: GameMode.flagToName.rawValue, correct: 22, total: 25, bestStreak: 9,
                             date: now.addingTimeInterval(-86_400), isSprint: true),
            QuizResultRecord(packID: "a", mode: QuizResultRecord.studyMode, correct: 5, total: 8, bestStreak: 0,
                             date: now.addingTimeInterval(-2 * 86_400)),
            QuizResultRecord(packID: "w", mode: GameMode.findOnMap.rawValue, correct: 7, total: 10, bestStreak: 4,
                             date: now, isDaily: true),
        ]
        let stats = Achievements.stats(reviews: [], results: results, favourites: 3, packSizes: [:], now: now)
        XCTAssertEqual(stats.quizzesPlayed, 3)
        XCTAssertEqual(stats.perfectRounds, 1)
        XCTAssertEqual(stats.bestSprint, 22)
        XCTAssertEqual(stats.bestTypingStreak, 10)
        XCTAssertEqual(stats.studySessions, 1)
        XCTAssertEqual(stats.dailyChallenges, 1)
        XCTAssertEqual(stats.longestStreak, 3)

        let earned = Set(Achievements.newlyEarned(stats, alreadyUnlocked: ["first-quiz"]).map(\.id))
        XCTAssertTrue(earned.isSuperset(of: ["perfect-round", "streak-3", "sprint-20", "typing-10", "daily-1"]))
        XCTAssertFalse(earned.contains("first-quiz"), "Already unlocked")
        XCTAssertFalse(earned.contains("streak-7"))
    }

    func testAchievementIDsAreUnique() {
        XCTAssertEqual(Set(Achievements.all.map(\.id)).count, Achievements.all.count)
    }
}

final class SyncEncodingTests: XCTestCase {
    @MainActor
    func testReviewRoundTrip() throws {
        let state = ReviewState(ease: 2.36, intervalDays: 6, repetitions: 2, lapses: 1,
                                due: Date(timeIntervalSince1970: 1_790_100_000),
                                lastReviewed: Date(timeIntervalSince1970: 1_790_000_000))
        let snapshot = ReviewSnapshot(packID: "jp-prefectures", regionID: "JP-13", state: state,
                                      correctCount: 4, incorrectCount: 1)
        // Firestore hands numbers back as NSNumber.
        let stored = SyncService.data(snapshot).mapValues { value -> Any in
            if let number = value as? Double { return NSNumber(value: number) }
            if let number = value as? Int { return NSNumber(value: number) }
            return value
        }
        XCTAssertEqual(SyncService.reviewSnapshot(stored), snapshot)
        XCTAssertEqual(SyncService.docID(snapshot.ref.key), "jp-prefectures|JP-13")
    }
}
