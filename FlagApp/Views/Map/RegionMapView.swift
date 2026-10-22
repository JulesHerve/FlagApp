import MapKit
import SwiftUI

/// A flat "atlas" map of a pack's regions.
///
/// The Apple base map is covered by an ocean layer drawn above its labels, so place names
/// can't give answers away; a coarse land layer underneath gives geographic context.
struct RegionMapView: View {
    let pack: Pack
    let geometry: PackGeometry
    /// Fill colour for each region.
    var fill: (Region) -> Color = { _ in MapPalette.region }
    /// When this changes, the camera flies to the region.
    var focus: Region?
    var onTap: ((Region) -> Void)?

    @Environment(PackStore.self) private var store
    @State private var position: MapCameraPosition

    init(
        pack: Pack,
        geometry: PackGeometry,
        fill: @escaping (Region) -> Color = { _ in MapPalette.region },
        focus: Region? = nil,
        onTap: ((Region) -> Void)? = nil
    ) {
        self.pack = pack
        self.geometry = geometry
        self.fill = fill
        self.focus = focus
        self.onTap = onTap
        let start = focus?.focusRegion ?? pack.initialMapRegion
        _position = State(initialValue: .region(start))
    }

    private struct Marker: Identifiable {
        let region: Region
        let coordinate: CLLocationCoordinate2D
        var id: String { region.id }
    }

    private var markers: [Marker] {
        pack.regions.compactMap { region in
            guard region.showsMarker, let coordinate = region.labelCoordinate else { return nil }
            return Marker(region: region, coordinate: coordinate)
        }
    }

    var body: some View {
        let regionsByID = Dictionary(uniqueKeysWithValues: pack.regions.map { ($0.id, $0) })

        MapReader { proxy in
            Map(position: $position, interactionModes: [.pan, .zoom]) {
                ForEach(Self.oceanTiles) { tile in
                    MapPolygon(coordinates: tile.coordinates)
                        .foregroundStyle(MapPalette.ocean)
                        .mapOverlayLevel(level: .aboveLabels)
                }
                ForEach(store.basemap) { shape in
                    MapPolygon(shape.polygon)
                        .foregroundStyle(MapPalette.context)
                        .mapOverlayLevel(level: .aboveLabels)
                }
                ForEach(geometry.shapes) { shape in
                    MapPolygon(shape.polygon)
                        .foregroundStyle(regionsByID[shape.regionID].map(fill) ?? MapPalette.region)
                        .stroke(MapPalette.border, lineWidth: 0.6)
                        .mapOverlayLevel(level: .aboveLabels)
                }
                ForEach(markers) { marker in
                    Annotation(marker.region.name, coordinate: marker.coordinate, anchor: .center) {
                        Circle()
                            .fill(fill(marker.region))
                            .overlay { Circle().strokeBorder(MapPalette.border, lineWidth: 1) }
                            .frame(width: 14, height: 14)
                            .padding(8)
                            .contentShape(Circle())
                            .onTapGesture { onTap?(marker.region) }
                            .accessibilityLabel(onTap == nil ? marker.region.name : "Map marker")
                    }
                    .annotationTitles(.hidden)
                }
            }
            .mapStyle(.standard(elevation: .flat, pointsOfInterest: .excludingAll))
            .onTapGesture { point in
                guard let onTap, let coordinate = proxy.convert(point, from: .local) else { return }
                if let id = geometry.regionID(at: coordinate), let region = regionsByID[id] {
                    onTap(region)
                } else if let region = nearestMarker(to: point, proxy: proxy) {
                    onTap(region)
                }
            }
        }
        .onChange(of: focus) { _, region in
            guard let target = region?.focusRegion ?? (region == nil ? pack.initialMapRegion : nil) else { return }
            withAnimation(.easeInOut(duration: 0.6)) {
                position = .region(target)
            }
        }
    }

    /// Small regions are easy to miss, so a tap near a marker counts as a tap on it.
    private func nearestMarker(to point: CGPoint, proxy: MapProxy, tolerance: CGFloat = 28) -> Region? {
        var best: (region: Region, distance: CGFloat)?
        for marker in markers {
            guard let screen = proxy.convert(marker.coordinate, to: .local) else { continue }
            let distance = hypot(screen.x - point.x, screen.y - point.y)
            if distance <= tolerance, distance < (best?.distance ?? .infinity) {
                best = (marker.region, distance)
            }
        }
        return best?.region
    }

    // MARK: - Ocean cover

    private struct OceanTile: Identifiable {
        let id: Int
        let coordinates: [CLLocationCoordinate2D]
    }

    /// Four quarter-globe rectangles; a single polygon spanning 360° renders unreliably.
    private static let oceanTiles: [OceanTile] = (0..<4).map { index in
        let west = -180.0 + Double(index) * 90
        let east = west + 90
        var coordinates: [CLLocationCoordinate2D] = []
        for lon in stride(from: west, through: east, by: 15) {
            coordinates.append(CLLocationCoordinate2D(latitude: 85, longitude: lon))
        }
        for lon in stride(from: east, through: west, by: -15) {
            coordinates.append(CLLocationCoordinate2D(latitude: -85, longitude: lon))
        }
        return OceanTile(id: index, coordinates: coordinates)
    }
}
