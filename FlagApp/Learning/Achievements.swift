import Foundation
import SwiftData

/// Everything achievements are measured against.
struct AchievementStats: Equatable {
    var flagsStudied = 0
    var flagsMastered = 0
    var quizzesPlayed = 0
    var perfectRounds = 0
    var dailyChallenges = 0
    var longestStreak = 0
    var bestSprint = 0
    var favourites = 0
    var packsPlayed = 0
    var packsCompleted = 0
    var bestTypingStreak = 0
    var bestMapStreak = 0
    var studySessions = 0
    /// Known (familiar or mastered) flags at each nicheness level.
    var knownByLevel: [NicheLevel: Int] = [:]
    /// Known flags among the most niche in the app.
    var deepCuts = 0
}

struct Achievement: Identifiable {
    let id: String
    let title: String
    let detail: String
    let symbol: String
    let goal: Int
    let value: (AchievementStats) -> Int

    func isEarned(_ stats: AchievementStats) -> Bool { value(stats) >= goal }

    func progress(_ stats: AchievementStats) -> Double {
        min(1, Double(value(stats)) / Double(goal))
    }
}

enum Achievements {
    static let all: [Achievement] = [
        Achievement(id: "first-quiz", title: "First Flag", detail: "Finish your first quiz",
                    symbol: "flag.checkered", goal: 1) { $0.quizzesPlayed },
        Achievement(id: "perfect-round", title: "Flawless", detail: "Finish a round of 10 or more without a mistake",
                    symbol: "checkmark.seal.fill", goal: 1) { $0.perfectRounds },
        Achievement(id: "perfect-10", title: "Perfectionist", detail: "Finish 10 flawless rounds",
                    symbol: "seal.fill", goal: 10) { $0.perfectRounds },
        Achievement(id: "streak-3", title: "Warming Up", detail: "Practise 3 days in a row",
                    symbol: "flame", goal: 3) { $0.longestStreak },
        Achievement(id: "streak-7", title: "On Fire", detail: "Practise 7 days in a row",
                    symbol: "flame.fill", goal: 7) { $0.longestStreak },
        Achievement(id: "streak-30", title: "Unstoppable", detail: "Practise 30 days in a row",
                    symbol: "flame.circle.fill", goal: 30) { $0.longestStreak },
        Achievement(id: "streak-100", title: "Legend", detail: "Practise 100 days in a row",
                    symbol: "crown.fill", goal: 100) { $0.longestStreak },
        Achievement(id: "daily-1", title: "Daily Dose", detail: "Finish a daily challenge",
                    symbol: "calendar", goal: 1) { $0.dailyChallenges },
        Achievement(id: "daily-30", title: "Regular", detail: "Finish 30 daily challenges",
                    symbol: "calendar.badge.checkmark", goal: 30) { $0.dailyChallenges },
        Achievement(id: "studied-50", title: "Explorer", detail: "Study 50 different flags",
                    symbol: "binoculars.fill", goal: 50) { $0.flagsStudied },
        Achievement(id: "studied-500", title: "Globetrotter", detail: "Study 500 different flags",
                    symbol: "globe.europe.africa.fill", goal: 500) { $0.flagsStudied },
        Achievement(id: "studied-2000", title: "Vexillologist", detail: "Study 2,000 different flags",
                    symbol: "books.vertical.fill", goal: 2000) { $0.flagsStudied },
        Achievement(id: "mastered-25", title: "Sharp Eye", detail: "Master 25 flags",
                    symbol: "eye.fill", goal: 25) { $0.flagsMastered },
        Achievement(id: "mastered-195", title: "World Class", detail: "Master 195 flags",
                    symbol: "star.circle.fill", goal: 195) { $0.flagsMastered },
        Achievement(id: "mastered-1000", title: "Flag Sage", detail: "Master 1,000 flags",
                    symbol: "sparkles", goal: 1000) { $0.flagsMastered },
        Achievement(id: "pack-complete", title: "Pack Complete", detail: "Know every flag in a pack",
                    symbol: "square.stack.3d.up.fill", goal: 1) { $0.packsCompleted },
        Achievement(id: "packs-complete-10", title: "Completionist", detail: "Know every flag in 10 packs",
                    symbol: "square.stack.3d.up.badge.automatic.fill", goal: 10) { $0.packsCompleted },
        Achievement(id: "packs-10", title: "Wanderer", detail: "Play 10 different packs",
                    symbol: "map.fill", goal: 10) { $0.packsPlayed },
        Achievement(id: "sprint-20", title: "Speed Demon", detail: "Get 20 right in one 60-second sprint",
                    symbol: "bolt.fill", goal: 20) { $0.bestSprint },
        Achievement(id: "typing-10", title: "Speller", detail: "Type 10 names right in a row",
                    symbol: "keyboard.fill", goal: 10) { $0.bestTypingStreak },
        Achievement(id: "map-10", title: "Cartographer", detail: "Find 10 flags on the map in a row",
                    symbol: "mappin.and.ellipse", goal: 10) { $0.bestMapStreak },
        Achievement(id: "favourites-10", title: "Collector", detail: "Save 10 favourite flags",
                    symbol: "star.fill", goal: 10) { $0.favourites },
        Achievement(id: "study-10", title: "Bookworm", detail: "Finish 10 flashcard sessions",
                    symbol: "rectangle.on.rectangle.angled", goal: 10) { $0.studySessions },
        Achievement(id: "niche-2", title: "Off the Beaten Track", detail: "Know 10 Off the Beaten Track flags",
                    symbol: NicheLevel.offTheBeatenTrack.symbol, goal: NicheProfile.threshold) {
            $0.knownByLevel[.offTheBeatenTrack] ?? 0
        },
        Achievement(id: "niche-3", title: "Niche Explorer", detail: "Know 10 Niche flags",
                    symbol: NicheLevel.niche.symbol, goal: NicheProfile.threshold) { $0.knownByLevel[.niche] ?? 0 },
        Achievement(id: "niche-4", title: "Deep Diver", detail: "Know 10 Very Niche flags",
                    symbol: NicheLevel.veryNiche.symbol, goal: NicheProfile.threshold) { $0.knownByLevel[.veryNiche] ?? 0 },
        Achievement(id: "niche-5", title: "Ultra Nicher", detail: "Know 10 Ultra Niche flags",
                    symbol: NicheLevel.ultraNiche.symbol, goal: NicheProfile.threshold) { $0.knownByLevel[.ultraNiche] ?? 0 },
        Achievement(id: "deep-cut", title: "Deep Cut", detail: "Know one of the 100 most niche flags in the app",
                    symbol: "diamond.fill", goal: 1) { $0.deepCuts },
        Achievement(id: "niche-50", title: "Hipster", detail: "Know 50 Ultra Niche flags",
                    symbol: "eyeglasses", goal: 50) { $0.knownByLevel[.ultraNiche] ?? 0 },
    ]

    static func achievement(id: String) -> Achievement? {
        all.first { $0.id == id }
    }

    /// Stats from stored progress. `packSizes` maps pack ID to its number of regions.
    static func stats(reviews: [ReviewRecord], results: [QuizResultRecord], favourites: Int,
                      packSizes: [String: Int], niche: NicheIndex = .empty, now: Date = .now) -> AchievementStats {
        var stats = AchievementStats()
        var familiarByPack: [String: Int] = [:]
        var knownKeys: [String] = []
        for record in reviews {
            let mastery = Mastery(record.state)
            if mastery != .new { stats.flagsStudied += 1 }
            if mastery == .mastered { stats.flagsMastered += 1 }
            if mastery >= .familiar {
                familiarByPack[record.packID, default: 0] += 1
                knownKeys.append(record.key)
            }
        }
        let profile = NicheProfile.make(knownKeys: knownKeys, index: niche)
        stats.knownByLevel = profile.known
        stats.deepCuts = profile.deepCuts
        stats.packsCompleted = familiarByPack.filter { packID, count in
            guard let size = packSizes[packID], size > 0 else { return false }
            return count >= size
        }.count

        let quizzes = results.filter { $0.mode != QuizResultRecord.studyMode }
        stats.quizzesPlayed = quizzes.count
        stats.perfectRounds = quizzes.filter { !$0.isSprint && $0.total >= 10 && $0.correct == $0.total }.count
        stats.dailyChallenges = quizzes.filter(\.isDaily).count
        stats.bestSprint = quizzes.filter(\.isSprint).map(\.correct).max() ?? 0
        stats.bestTypingStreak = quizzes.filter { $0.mode == GameMode.typeName.rawValue }.map(\.bestStreak).max() ?? 0
        stats.bestMapStreak = quizzes.filter { $0.mode == GameMode.findOnMap.rawValue }.map(\.bestStreak).max() ?? 0
        stats.packsPlayed = Set(results.map(\.packID)).count
        stats.studySessions = results.count - quizzes.count
        stats.longestStreak = Streaks.summary(activityDates: results.map(\.date), now: now).longest
        stats.favourites = favourites
        return stats
    }

    static func newlyEarned(_ stats: AchievementStats, alreadyUnlocked: Set<String>) -> [Achievement] {
        all.filter { !alreadyUnlocked.contains($0.id) && $0.isEarned(stats) }
    }
}
