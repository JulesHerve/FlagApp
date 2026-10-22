@testable import FlagApp
import XCTest

/// Sanity checks over the bundled pack data produced by tools/build_packs.py.
final class PackDataTests: XCTestCase {
    private let store = PackStore()

    func testCatalogHasAvailablePacks() {
        XCTAssertFalse(store.catalog.sections.isEmpty)
        XCTAssertFalse(store.availablePackIDs.isEmpty)
        XCTAssertFalse(store.basemap.isEmpty)
    }

    func testEveryAvailablePackLoadsWithValidRegions() throws {
        for id in store.availablePackIDs {
            let pack = try XCTUnwrap(store.pack(id: id), "Pack \(id) failed to load")
            XCTAssertEqual(pack.regions.count, store.entry(id: id)?.regionCount)
            XCTAssertEqual(Set(pack.regions.map(\.id)).count, pack.regions.count, "Duplicate region IDs in \(id)")

            for region in pack.regions {
                // A region with no flag of its own explains why in its note.
                XCTAssertTrue(region.flag.exists || region.note != nil, "\(id)/\(region.id) has no flag")
                if pack.showsMap {
                    XCTAssertNotNil(region.labelCoordinate, "\(id)/\(region.id) has no label point")
                    XCTAssertTrue(!region.polygons.isEmpty || region.showsMarker, "\(id)/\(region.id) can't be tapped")
                }
                if case .asset = region.flag {
                    XCTAssertNotNil(FlagImageLoader.bundledImage(for: region.flag), "Missing bundled flag for \(id)/\(region.id)")
                }
            }
        }
    }

    func testEveryAvailablePackHasALevelAndRankedFlags() throws {
        XCTAssertGreaterThan(store.catalog.rankedFlags ?? 0, 2000)
        XCTAssertGreaterThan(store.nicheIndex.total, 2000)
        for entry in store.catalog.entries where entry.available {
            XCTAssertNotNil(entry.level, "\(entry.id) has no nicheness level")
            let pack = try XCTUnwrap(store.pack(id: entry.id))
            XCTAssertEqual(pack.nicheLevel, entry.nicheLevel)
            for region in pack.regions where region.isQuizzable {
                XCTAssertNotNil(region.nicheRank, "\(entry.id)/\(region.id) isn't ranked")
            }
        }
    }

    func testNichenessOrdersFamousFlagsFirst() throws {
        let world = try XCTUnwrap(store.pack(id: "world-countries"))
        let slovenia = try XCTUnwrap(store.pack(id: "si-municipalities"))
        let usa = try XCTUnwrap(world.region(id: "US")?.nicheRank)
        let vatican = try XCTUnwrap(world.region(id: "VA")?.nicheRank)
        XCTAssertLessThan(usa, vatican)
        let mostNicheCountry = try XCTUnwrap(world.regions.compactMap(\.nicheRank).max())
        XCTAssertTrue(slovenia.regions.compactMap(\.nicheRank).allSatisfy { $0 > mostNicheCountry })
        XCTAssertEqual(store.entry(id: "world-countries")?.nicheLevel, .mainstream)
        XCTAssertEqual(store.entry(id: "si-municipalities")?.nicheLevel, .ultraNiche)
    }

    func testBundledFlagsLoadFromCategoryFolders() {
        XCTAssertNotNil(FlagImageLoader.bundledImage(for: .asset("Countries/Japan")))
        XCTAssertNotNil(FlagImageLoader.bundledImage(for: .asset("JapanesePrefectures/Tokyo")))
        XCTAssertNotNil(FlagImageLoader.bundledImage(for: .asset("GermanStates/Bavaria")))
        XCTAssertNil(FlagImageLoader.bundledImage(for: .asset("Japan")), "Flags live in folders, not the root")
    }

    func testCorrectedFlagsAreNotTheFrenchTricolour() throws {
        let france = try XCTUnwrap(FlagImageLoader.bundledImage(for: .asset("Countries/France"))?.pngData())
        for asset in ["Territories/SaintPierreAndMiquelon", "Territories/NewCaledonia",
                      "FrenchRegions/FrenchGuiana", "FrenchRegions/Guadeloupe", "FrenchRegions/Mayotte"] {
            let image = try XCTUnwrap(FlagImageLoader.bundledImage(for: .asset(asset))?.pngData(), asset)
            XCTAssertNotEqual(image, france, asset)
        }
    }

    func testQuizSkipsRegionsSharingTheirParentsFlag() throws {
        let pack = try XCTUnwrap(store.pack(id: "territories"))
        XCTAssertFalse(try XCTUnwrap(pack.region(id: "BL")).isQuizzable)
        XCTAssertFalse(try XCTUnwrap(pack.region(id: "MF")).isQuizzable)
        let session = QuizSession(pack: pack, regions: pack.regions,
                                  config: QuizConfig(questionCount: nil), states: [:]) { _, _ in }
        XCTAssertFalse(session.questions.contains { ["BL", "MF"].contains($0.answer.id) })
        XCTAssertFalse(session.questions.flatMap(\.options).contains { ["BL", "MF"].contains($0.id) })
    }

    func testHitTestingFindsRegionsAtTheirLabels() throws {
        let pack = try XCTUnwrap(store.pack(id: "jp-prefectures"))
        let geometry = store.geometry(for: pack)
        let tokyo = try XCTUnwrap(pack.region(id: "JP-13"))
        XCTAssertEqual(geometry.regionID(at: try XCTUnwrap(tokyo.labelCoordinate)), "JP-13")

        let world = try XCTUnwrap(store.pack(id: "world-countries"))
        let worldGeometry = store.geometry(for: world)
        // Lesotho is an enclave inside South Africa.
        let lesotho = try XCTUnwrap(world.region(id: "LS"))
        XCTAssertEqual(worldGeometry.regionID(at: try XCTUnwrap(lesotho.labelCoordinate)), "LS")
        // Middle of the Atlantic.
        XCTAssertNil(worldGeometry.regionID(at: .init(latitude: 30, longitude: -40)))
    }

    func testWikidataFlagParsingPrefersCurrentFlag() {
        let json = """
        {"claims":{"P41":[
          {"rank":"normal","mainsnak":{"datavalue":{"value":"Old flag.svg"}},"qualifiers":{"P582":[{}]}},
          {"rank":"normal","mainsnak":{"datavalue":{"value":"Current flag.svg"}}},
          {"rank":"deprecated","mainsnak":{"datavalue":{"value":"Wrong flag.svg"}}}
        ]}}
        """
        XCTAssertEqual(FlagImageLoader.currentFlagFileName(fromClaimsJSON: Data(json.utf8)), "Current flag.svg")

        let preferred = """
        {"claims":{"P41":[
          {"rank":"normal","mainsnak":{"datavalue":{"value":"A.svg"}}},
          {"rank":"preferred","mainsnak":{"datavalue":{"value":"B.svg"}}}
        ]}}
        """
        XCTAssertEqual(FlagImageLoader.currentFlagFileName(fromClaimsJSON: Data(preferred.utf8)), "B.svg")
    }
}
