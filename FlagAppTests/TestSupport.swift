@testable import FlagApp
import Foundation

func makeRegion(
    _ id: String,
    name: String? = nil,
    aliases: [String]? = nil,
    difficulty: Int = 2,
    polygons: [[[Double]]] = [],
    niche: Double? = nil
) -> Region {
    Region(
        id: id,
        name: name ?? id,
        aliases: aliases,
        localName: nil,
        difficulty: difficulty,
        flag: .asset("Test/\(id)"),
        label: [0, 0],
        polygons: polygons,
        wikidata: nil,
        note: nil,
        marker: nil,
        excludeFromQuiz: nil,
        niche: niche,
        nicheRank: nil
    )
}

func makePack(regions: [Region], ignoredWords: [String] = []) -> Pack {
    Pack(
        id: "test",
        version: 1,
        title: "Test",
        subtitle: nil,
        category: "national",
        level: 1,
        group: nil,
        country: nil,
        camera: .init(center: [0, 0], span: [10, 10]),
        ignoredWords: ignoredWords,
        hasMap: nil,
        disputedNote: nil,
        flagNote: nil,
        attribution: [],
        regions: regions
    )
}
