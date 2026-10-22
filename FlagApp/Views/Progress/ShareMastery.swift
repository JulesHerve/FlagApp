import MapKit
import SwiftUI

/// The pack's regions drawn flat (Mercator), coloured by mastery. Unlike `Map`, a Canvas
/// can be rendered to an image for sharing.
struct MasteryMapCanvas: View {
    let pack: Pack
    let geometry: PackGeometry
    let basemap: [PackGeometry.Shape]
    let mastery: [String: Mastery]

    var body: some View {
        let rect = Self.mapRect(for: pack)
        Canvas { context, size in
            func point(_ p: MKMapPoint) -> CGPoint {
                CGPoint(x: (p.x - rect.minX) / rect.width * size.width,
                        y: (p.y - rect.minY) / rect.height * size.height)
            }
            func addRing(_ polygon: MKPolygon, to path: inout Path) {
                let points = polygon.points()
                guard polygon.pointCount > 2 else { return }
                path.move(to: point(points[0]))
                for i in 1..<polygon.pointCount { path.addLine(to: point(points[i])) }
                path.closeSubpath()
            }
            func path(_ polygon: MKPolygon) -> Path {
                var path = Path()
                addRing(polygon, to: &path)
                for hole in polygon.interiorPolygons ?? [] { addRing(hole, to: &path) }
                return path
            }

            context.fill(Path(CGRect(origin: .zero, size: size)), with: .color(MapPalette.ocean))
            for shape in basemap {
                context.fill(path(shape.polygon), with: .color(MapPalette.context))
            }
            for shape in geometry.shapes {
                let shapePath = path(shape.polygon)
                context.fill(shapePath, with: .color((mastery[shape.regionID] ?? .new).color),
                             style: FillStyle(eoFill: true))
                context.stroke(shapePath, with: .color(MapPalette.border), lineWidth: 0.4)
            }
            for region in pack.regions where region.showsMarker {
                guard let coordinate = region.labelCoordinate else { continue }
                let center = point(MKMapPoint(coordinate))
                let dot = Path(ellipseIn: CGRect(x: center.x - 2.5, y: center.y - 2.5, width: 5, height: 5))
                context.fill(dot, with: .color((mastery[region.id] ?? .new).color))
                context.stroke(dot, with: .color(MapPalette.border), lineWidth: 0.4)
            }
        }
        .aspectRatio(max(0.6, min(2.2, rect.width / rect.height)), contentMode: .fit)
    }

    /// The pack's camera area in map points, clamped to one copy of the world.
    static func mapRect(for pack: Pack) -> MKMapRect {
        let region = pack.initialMapRegion
        let north = min(85, region.center.latitude + region.span.latitudeDelta / 2)
        let south = max(-85, region.center.latitude - region.span.latitudeDelta / 2)
        let west = max(-180, region.center.longitude - region.span.longitudeDelta / 2)
        let east = min(180, region.center.longitude + region.span.longitudeDelta / 2)
        let topLeft = MKMapPoint(CLLocationCoordinate2D(latitude: north, longitude: west))
        let bottomRight = MKMapPoint(CLLocationCoordinate2D(latitude: south, longitude: east))
        return MKMapRect(x: topLeft.x, y: topLeft.y,
                         width: max(1, bottomRight.x - topLeft.x), height: max(1, bottomRight.y - topLeft.y))
    }
}

/// The image people share: their mastery map plus a summary.
struct MasteryShareCard: View {
    let pack: Pack
    let geometry: PackGeometry
    let basemap: [PackGeometry.Shape]
    let mastery: [String: Mastery]

    var body: some View {
        let counts = Dictionary(grouping: pack.regions) { mastery[$0.id] ?? .new }.mapValues(\.count)
        let known = (counts[.familiar] ?? 0) + (counts[.mastered] ?? 0)

        VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 2) {
                Text("My flag map")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                Text(pack.title)
                    .font(.title2.bold())
            }
            MasteryMapCanvas(pack: pack, geometry: geometry, basemap: basemap, mastery: mastery)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            HStack {
                ForEach(Mastery.allCases.reversed(), id: \.self) { level in
                    HStack(spacing: 4) {
                        Circle().fill(level.color).frame(width: 10, height: 10)
                        Text("\(counts[level] ?? 0) \(level.title.lowercased())")
                            .font(.caption)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
            HStack {
                Text("I know \(known) of \(pack.regions.count) flags")
                    .font(.headline)
                Spacer()
                Label("FlagApp", systemImage: "flag.fill")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
            }
        }
        .padding(20)
        .background(Color.white)
        .environment(\.colorScheme, .light)
    }
}

struct ShareMasterySheet: View {
    let pack: Pack
    let geometry: PackGeometry
    let mastery: [String: Mastery]

    @Environment(PackStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var image: UIImage?

    var body: some View {
        NavigationStack {
            VStack(spacing: 20) {
                if let image {
                    Image(uiImage: image)
                        .resizable()
                        .scaledToFit()
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                        .shadow(color: .black.opacity(0.15), radius: 10, y: 4)
                    ShareLink(item: Image(uiImage: image),
                              preview: SharePreview(pack.title, image: Image(uiImage: image))) {
                        Label("Share", systemImage: "square.and.arrow.up")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .controlSize(.large)
                } else {
                    ProgressView()
                }
            }
            .padding()
            .frame(maxHeight: .infinity)
            .background(Color(.systemGroupedBackground))
            .navigationTitle("Share your map")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") { dismiss() }
                }
            }
            .task { render() }
        }
    }

    private func render() {
        let card = MasteryShareCard(pack: pack, geometry: geometry, basemap: store.basemap, mastery: mastery)
            .frame(width: 360)
        let renderer = ImageRenderer(content: card)
        renderer.scale = 3
        image = renderer.uiImage
    }
}
