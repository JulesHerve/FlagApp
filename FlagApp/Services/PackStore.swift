import Foundation
import Observation

/// Loads the catalog and packs bundled in `Resources/Packs`.
@Observable
final class PackStore {
    private(set) var catalog: Catalog
    /// Coarse world land drawn beneath every pack for context.
    let basemap: [PackGeometry.Shape]
    @ObservationIgnored private var packs: [String: Pack] = [:]
    @ObservationIgnored private var geometries: [String: PackGeometry] = [:]
    private let bundle: Bundle

    init(bundle: Bundle = .main) {
        self.bundle = bundle
        catalog = Self.load(Catalog.self, named: "catalog", in: bundle) ?? .empty
        basemap = PackGeometry.shapes(for: Self.load(Basemap.self, named: "basemap", in: bundle)?.polygons ?? [])
    }

    var availablePackIDs: [String] {
        catalog.sections.flatMap(\.packs).filter(\.available).map(\.id)
    }

    /// Number of regions in each available pack.
    var packSizes: [String: Int] {
        var sizes: [String: Int] = [:]
        for entry in catalog.sections.flatMap(\.packs) where entry.available {
            sizes[entry.id] = entry.regionCount
        }
        return sizes
    }

        func entry(id: String) -> Catalog.Entry? {
        catalog.sections.flatMap(\.packs).first { $0.id == id }
    }

    func pack(id: String) -> Pack? {
        if let pack = packs[id] { return pack }
        guard let pack = Self.load(Pack.self, named: id, in: bundle) else { return nil }
        packs[id] = pack
        return pack
    }

    func geometry(for pack: Pack) -> PackGeometry {
        if let geometry = geometries[pack.id] { return geometry }
        let geometry = PackGeometry(pack: pack)
        geometries[pack.id] = geometry
        return geometry
    }

    func region(_ ref: RegionRef) -> Region? {
        pack(id: ref.packID)?.region(id: ref.regionID)
    }

    private struct Basemap: Decodable {
        let polygons: [[[Double]]]
    }

    private static func load<T: Decodable>(_ type: T.Type, named name: String, in bundle: Bundle) -> T? {
        guard let url = bundle.url(forResource: name, withExtension: "json", subdirectory: "Packs") else {
            print("PackStore: missing Packs/\(name).json")
            return nil
        }
        do {
            return try JSONDecoder().decode(T.self, from: Data(contentsOf: url))
        } catch {
            print("PackStore: failed to decode \(name).json: \(error)")
            return nil
        }
    }
}
