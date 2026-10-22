import MapKit
import SwiftUI

extension Mastery {
    /// A sequential, colour-blind-safe scale (light → dark) so progress reads by lightness
    /// as well as hue.
    var color: Color {
        switch self {
        case .new: Color(red: 0.86, green: 0.87, blue: 0.89)
        case .learning: Color(red: 0.65, green: 0.80, blue: 0.93)
        case .familiar: Color(red: 0.26, green: 0.57, blue: 0.84)
        case .mastered: Color(red: 0.10, green: 0.25, blue: 0.55)
        }
    }
}

enum MapPalette {
    static let ocean = Color(red: 0.80, green: 0.88, blue: 0.95)
    static let context = Color(red: 0.93, green: 0.92, blue: 0.89)
    static let region = Color(red: 0.97, green: 0.96, blue: 0.93)
    static let border = Color(red: 0.45, green: 0.45, blue: 0.48)
    static let correct = Color(red: 0.16, green: 0.62, blue: 0.36)
    static let wrong = Color(red: 0.85, green: 0.27, blue: 0.22)
    static let selected = Color.orange
}

extension Pack {
    var initialMapRegion: MKCoordinateRegion {
        let center = CLLocationCoordinate2D(latitude: camera.center[0], longitude: camera.center[1])
        // MapKit rejects regions that extend past the poles or wrap the globe more than once.
        let maxLatitudeSpan = max(1, 2 * (90 - abs(center.latitude)) - 1)
        let span = MKCoordinateSpan(
            latitudeDelta: min(camera.span[0], maxLatitudeSpan),
            longitudeDelta: min(camera.span[1], 359)
        )
        return MKCoordinateRegion(center: center, span: span)
    }
}

extension Region {
    /// A camera region framing this region on the map.
    var focusRegion: MKCoordinateRegion? {
        var minLat = Double.infinity, maxLat = -Double.infinity
        var minLon = Double.infinity, maxLon = -Double.infinity
        for polygon in polygons {
            guard let outline = polygon.first else { continue }
            for i in stride(from: 0, to: outline.count - 1, by: 2) {
                minLon = min(minLon, outline[i]); maxLon = max(maxLon, outline[i])
                minLat = min(minLat, outline[i + 1]); maxLat = max(maxLat, outline[i + 1])
            }
        }
        if minLat.isFinite, maxLon - minLon < 180 {
            let center = CLLocationCoordinate2D(latitude: (minLat + maxLat) / 2, longitude: (minLon + maxLon) / 2)
            let maxLatitudeSpan = max(1, 2 * (90 - abs(center.latitude)) - 1)
            let span = MKCoordinateSpan(latitudeDelta: min(max((maxLat - minLat) * 1.8, 2), maxLatitudeSpan),
                                        longitudeDelta: min(max((maxLon - minLon) * 1.8, 2), 359))
            return MKCoordinateRegion(center: center, span: span)
        }
        guard let coordinate = labelCoordinate else { return nil }
        return MKCoordinateRegion(center: coordinate, span: MKCoordinateSpan(latitudeDelta: 12, longitudeDelta: 12))
    }
}
