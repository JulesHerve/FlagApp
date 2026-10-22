import Foundation

/// Checks typed answers, forgiving case, accents, punctuation, articles and small typos.
struct AnswerMatcher {
    enum Verdict: Equatable {
        case exact
        /// Close enough to count, e.g. one letter off. Carries the canonical spelling.
        case close(String)
        case wrong
    }

    let ignoredWords: Set<String>

    init(ignoredWords: [String] = []) {
        self.ignoredWords = Set(ignoredWords.map { AnswerMatcher.fold($0) })
    }

    /// - Parameters:
    ///   - names: The accepted names, canonical spelling first.
    ///   - otherNames: Names of other regions. A guess that exactly names a different region
    ///     is wrong even if it is within typo distance (e.g. "Austria" for "Australia").
    func check(_ input: String, against names: [String], otherNames: [String] = []) -> Verdict {
        let guess = normalize(input)
        guard !guess.isEmpty else { return .wrong }
        let acceptedExactly = names.contains { normalize($0) == guess }
        if !acceptedExactly, otherNames.contains(where: { normalize($0) == guess }) {
            return .wrong
        }

        var best: (name: String, distance: Int)?
        for name in names {
            let target = normalize(name)
            if guess == target { return .exact }
            let distance = Self.levenshtein(guess, target)
            if distance <= Self.tolerance(for: target), distance < (best?.distance ?? .max) {
                best = (name, distance)
            }
        }
        if let best { return .close(names.first ?? best.name) }
        return .wrong
    }

    func normalize(_ text: String) -> String {
        var words = Self.fold(text)
            .replacingOccurrences(of: "&", with: " and ")
            .split { !$0.isLetter && !$0.isNumber }
            .map(String.init)

        words = words.map(Self.canonical)
        let filtered = words.filter { $0 != "the" && $0 != "of" && !ignoredWords.contains($0) }
        // Never strip a name down to nothing (e.g. a region literally called "To").
        return (filtered.isEmpty ? words : filtered).joined(separator: " ")
    }

    /// Collapses common abbreviations so "Saint Lucia" and "St. Lucia" compare equal.
    private static func canonical(_ word: String) -> String {
        switch word {
        case "saint", "st", "ste", "sainte": "st"
        case "mount", "mt": "mt"
        default: word
        }
    }

    static func fold(_ text: String) -> String {
        text.folding(options: [.caseInsensitive, .diacriticInsensitive, .widthInsensitive], locale: nil)
            .replacingOccurrences(of: "ß", with: "ss")
            .replacingOccurrences(of: "ø", with: "o")
            .replacingOccurrences(of: "æ", with: "ae")
            .replacingOccurrences(of: "’", with: "'")
    }

    /// Allowed typos grow with the length of the answer.
    static func tolerance(for target: String) -> Int {
        switch target.count {
        case ..<5: 0
        case ..<10: 1
        default: 2
        }
    }

    static func levenshtein(_ a: String, _ b: String) -> Int {
        let a = Array(a), b = Array(b)
        if a.isEmpty { return b.count }
        if b.isEmpty { return a.count }
        var previous = Array(0...b.count)
        var current = [Int](repeating: 0, count: b.count + 1)
        for i in 1...a.count {
            current[0] = i
            for j in 1...b.count {
                let cost = a[i - 1] == b[j - 1] ? 0 : 1
                current[j] = min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost)
            }
            swap(&previous, &current)
        }
        return previous[b.count]
    }
}
