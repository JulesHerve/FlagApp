import CoreLocation
import MapKit

/// Map shapes for a pack, built once, plus hit-testing for taps.
final class PackGeometry {
    struct Shape: Identifiable {
        let id: String
        let regionID: String
        let polygon: MKPolygon
    }

    private struct Ring {
        /// Flat [lon, lat, …].
        let points: [Double]
        let minLon, maxLon, minLat, maxLat: Double
    }

    private struct HitShape {
        let regionID: String
        /// First ring is the outline, the rest are holes.
        let rings: [Ring]
        let area: Double
    }

    let shapes: [Shape]
    private let hitShapes: [HitShape]

    init(pack: Pack) {
        var shapes: [Shape] = []
        var hitShapes: [HitShape] = []

        for region in pack.regions {
            for (index, polygon) in region.polygons.enumerated() {
                guard let outline = polygon.first, outline.count >= 6 else { continue }
                let holes = polygon.dropFirst().map { ring -> MKPolygon in
                    let coordinates = Self.coordinates(ring)
                    return MKPolygon(coordinates: coordinates, count: coordinates.count)
                }
                let coordinates = Self.coordinates(outline)
                let mkPolygon = MKPolygon(coordinates: coordinates, count: coordinates.count, interiorPolygons: holes)
                shapes.append(Shape(id: "\(region.id)#\(index)", regionID: region.id, polygon: mkPolygon))

                let rings = polygon.map(Self.ring)
                hitShapes.append(HitShape(regionID: region.id, rings: rings, area: Self.area(outline)))
            }
        }

        self.shapes = shapes
        // Smallest first, so an enclave wins over the country that surrounds it.
        self.hitShapes = hitShapes.sorted { $0.area < $1.area }
    }

    /// Plain shapes with no hit-testing, e.g. for the context basemap.
    static func shapes(for polygons: [[[Double]]]) -> [Shape] {
        polygons.enumerated().compactMap { index, polygon in
            guard let outline = polygon.first, outline.count >= 6 else { return nil }
            let coordinates = Self.coordinates(outline)
            return Shape(id: "base#\(index)", regionID: "", polygon: MKPolygon(coordinates: coordinates, count: coordinates.count))
        }
    }

    /// The region containing `coordinate`, if any.
    func regionID(at coordinate: CLLocationCoordinate2D) -> String? {
        let lon = coordinate.longitude, lat = coordinate.latitude
        for shape in hitShapes where Self.contains(shape.rings, lon: lon, lat: lat) {
            return shape.regionID
        }
        return nil
    }

    // MARK: - Geometry helpers

    static func coordinates(_ flat: [Double]) -> [CLLocationCoordinate2D] {
        stride(from: 0, to: flat.count - 1, by: 2).map {
            CLLocationCoordinate2D(latitude: flat[$0 + 1], longitude: flat[$0])
        }
    }

    private static func ring(_ flat: [Double]) -> Ring {
        var minLon = Double.infinity, maxLon = -Double.infinity
        var minLat = Double.infinity, maxLat = -Double.infinity
        for i in stride(from: 0, to: flat.count - 1, by: 2) {
            minLon = min(minLon, flat[i]); maxLon = max(maxLon, flat[i])
            minLat = min(minLat, flat[i + 1]); maxLat = max(maxLat, flat[i + 1])
        }
        return Ring(points: flat, minLon: minLon, maxLon: maxLon, minLat: minLat, maxLat: maxLat)
    }

    private static func area(_ flat: [Double]) -> Double {
        var sum = 0.0
        let n = flat.count / 2
        for i in 0..<n {
            let j = (i + 1) % n
            sum += flat[2 * i] * flat[2 * j + 1] - flat[2 * j] * flat[2 * i + 1]
        }
        return abs(sum) / 2
    }

    /// Even-odd ray casting across the outline and its holes.
    private static func contains(_ rings: [Ring], lon: Double, lat: Double) -> Bool {
        guard let outline = rings.first,
              lon >= outline.minLon, lon <= outline.maxLon,
              lat >= outline.minLat, lat <= outline.maxLat else { return false }

        var inside = false
        for ring in rings {
            let p = ring.points
            let n = p.count / 2
            var j = n - 1
            for i in 0..<n {
                let xi = p[2 * i], yi = p[2 * i + 1]
                let xj = p[2 * j], yj = p[2 * j + 1]
                if (yi > lat) != (yj > lat), lon < (xj - xi) * (lat - yi) / (yj - yi) + xi {
                    inside.toggle()
                }
                j = i
            }
        }
        return inside
    }
}
