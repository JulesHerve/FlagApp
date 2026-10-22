import SwiftData
import SwiftUI

/// Everything about one flag: names, notes, progress and where it is on the map.
struct RegionDetailView: View {
    let pack: Pack
    let geometry: PackGeometry
    let region: Region

    @Environment(\.dismiss) private var dismiss
    @Environment(PackStore.self) private var store
    @Query private var records: [ReviewRecord]

    init(pack: Pack, geometry: PackGeometry, region: Region) {
        self.pack = pack
        self.geometry = geometry
        self.region = region
        let key = RegionRef(packID: pack.id, regionID: region.id).key
        _records = Query(filter: #Predicate<ReviewRecord> { $0.key == key })
    }

    private var record: ReviewRecord? { records.first }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    VStack(spacing: 12) {
                        FlagImage(region.flag, cornerRadius: 6)
                            .frame(maxHeight: 180)
                            .shadow(color: .black.opacity(0.12), radius: 6, y: 3)
                        VStack(spacing: 2) {
                            Text(region.name)
                                .font(.title.bold())
                                .multilineTextAlignment(.center)
                            if let localName = region.localName {
                                Text(localName)
                                    .font(.title3)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                    .listRowBackground(Color.clear)
                }

                Section {
                    if let aliases = region.aliases, !aliases.isEmpty {
                        LabeledContent("Also known as") {
                            Text(aliases.prefix(4).joined(separator: ", "))
                                .multilineTextAlignment(.trailing)
                        }
                    }
                    if let note = region.note {
                        Text(note)
                            .font(.callout)
                            .foregroundStyle(.secondary)
                    }
                }

                if let niche = region.niche {
                    Section("Nicheness") {
                        NicheSummary(score: niche, rank: region.nicheRank, total: store.catalog.rankedFlags)
                    }
                }

                Section("Your progress") {
                    LabeledContent("Status", value: Mastery(record?.state).title)
                    if let record {
                        LabeledContent("Correct", value: "\(record.correctCount)")
                        LabeledContent("Missed", value: "\(record.incorrectCount)")
                        LabeledContent("Next review") {
                            Text(record.due, format: .relative(presentation: .named))
                        }
                    }
                }

                if pack.showsMap {
                    Section("On the map") {
                        RegionMapView(
                            pack: pack,
                            geometry: geometry,
                            fill: { $0.id == region.id ? MapPalette.selected : MapPalette.region },
                            focus: region
                        )
                        .frame(height: 240)
                        .listRowInsets(EdgeInsets())
                    }
                }
            }
            .navigationTitle(region.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    FavoriteButton(ref: RegionRef(packID: pack.id, regionID: region.id))
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
        .presentationDetents([.medium, .large])
    }
}
