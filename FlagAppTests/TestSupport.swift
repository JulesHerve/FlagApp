@testable import FlagApp
import Foundation

/// Deterministic RNG so shuffles are reproducible in tests.
struct SeededGenerator: RandomNumberGenerator {
    private var state: UInt64

    init(seed: UInt64) { state = seed }

    mutating func next() -> UInt64 {
        state &+= 0x9E37_79B9_7F4A_7C15
        var z = state
        z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
        z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
        return z ^ (z >> 31)
    }
}

func makeRegion(
    _ id: String,
    name: String? = nil,
    aliases: [String]? = nil,
    difficulty: Int = 2,
    polygons: [[[Double]]] = []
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
        excludeFromQuiz: nil
    )
}

func makePack(regions: [Region], ignoredWords: [String] = []) -> Pack {
    Pack(
        id: "test",
        version: 1,
        title: "Test",
        subtitle: nil,
        category: "national",
        group: nil,
        country: nil,
        camera: .init(center: [0, 0], span: [10, 10]),
        ignoredWords: ignoredWords,
        disputedNote: nil,
        flagNote: nil,
        attribution: [],
        regions: regions
    )
}
