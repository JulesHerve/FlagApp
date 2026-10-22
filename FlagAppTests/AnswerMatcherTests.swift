@testable import FlagApp
import XCTest

final class AnswerMatcherTests: XCTestCase {
    private let matcher = AnswerMatcher()

    func testExactMatchIgnoresCaseAccentsAndPunctuation() {
        XCTAssertEqual(matcher.check("cote d'ivoire", against: ["Côte d'Ivoire"]), .exact)
        XCTAssertEqual(matcher.check("  SAO TOME & PRINCIPE ", against: ["São Tomé and Príncipe"]), .exact)
        XCTAssertEqual(matcher.check("hokkaido", against: ["Hokkaidō"]), .exact)
    }

    func testArticlesAndSaintAbbreviations() {
        XCTAssertEqual(matcher.check("Bahamas", against: ["The Bahamas"]), .exact)
        XCTAssertEqual(matcher.check("St Lucia", against: ["Saint Lucia"]), .exact)
        XCTAssertEqual(matcher.check("st. kitts and nevis", against: ["Saint Kitts and Nevis"]), .exact)
    }

    func testAliasesMatch() {
        XCTAssertEqual(matcher.check("Ivory Coast", against: ["Côte d'Ivoire", "Ivory Coast"]), .exact)
    }

    func testSmallTyposAreCloseAndReturnCanonicalSpelling() {
        XCTAssertEqual(matcher.check("Phillipines", against: ["Philippines"]), .close("Philippines"))
        XCTAssertEqual(matcher.check("Kazakstan", against: ["Kazakhstan"]), .close("Kazakhstan"))
    }

    func testShortNamesNeedExactSpelling() {
        XCTAssertEqual(matcher.check("Pero", against: ["Peru"]), .wrong)
        XCTAssertEqual(matcher.check("Iran", against: ["Iraq"]), .wrong)
    }

    func testWrongAnswers() {
        XCTAssertEqual(matcher.check("Austria", against: ["Australia"]), .wrong)
        XCTAssertEqual(matcher.check("", against: ["France"]), .wrong)
    }

    func testNamingAnotherRegionIsWrongEvenIfClose() {
        XCTAssertEqual(matcher.check("Gambia", against: ["Zambia"]), .close("Zambia"))
        XCTAssertEqual(matcher.check("Gambia", against: ["Zambia"], otherNames: ["The Gambia"]), .wrong)
        XCTAssertEqual(matcher.check("Zambia", against: ["Zambia"], otherNames: ["The Gambia"]), .exact)
    }

    func testIgnoredWordsAreDropped() {
        let japan = AnswerMatcher(ignoredWords: ["prefecture", "ken", "to"])
        XCTAssertEqual(japan.check("Aichi Prefecture", against: ["Aichi"]), .exact)
        XCTAssertEqual(japan.check("aichi-ken", against: ["Aichi"]), .exact)
        XCTAssertEqual(japan.check("Tokyo-to", against: ["Tokyo"]), .exact)
    }

    func testLevenshtein() {
        XCTAssertEqual(AnswerMatcher.levenshtein("kitten", "sitting"), 3)
        XCTAssertEqual(AnswerMatcher.levenshtein("", "abc"), 3)
        XCTAssertEqual(AnswerMatcher.levenshtein("same", "same"), 0)
    }
}
