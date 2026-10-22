import SwiftData
import SwiftUI

struct PackDetailView: View {
    let packID: String

    @Environment(PackStore.self) private var store

    var body: some View {
        if let pack = store.pack(id: packID) {
            PackDetailContent(pack: pack, geometry: store.geometry(for: pack))
        } else {
            ContentUnavailableView("Pack unavailable", systemImage: "exclamationmark.triangle",
                                   description: Text("This pack couldn't be loaded."))
        }
    }
}

private struct PackDetailContent: View {
    enum Sort: String, CaseIterable, Identifiable {
        case name = "Name", nicheness = "Nicheness", progress = "Progress"
        var id: String { rawValue }
    }

    let pack: Pack
    let geometry: PackGeometry

    @Environment(\.modelContext) private var context
    @Environment(PackStore.self) private var store
    @Environment(StoreService.self) private var storeService
    @Query private var records: [ReviewRecord]
    @State private var selectedRegion: Region?
    @State private var quizRequest: QuizRequest?
    @State private var studyRequest: StudyLaunch?
    @State private var isShowingPaywall = false
    @State private var isSharing = false
    @State private var sort = Sort.name
    @State private var isConfirmingReset = false

    private let columns = [GridItem(.adaptive(minimum: 96), spacing: 10)]

    init(pack: Pack, geometry: PackGeometry) {
        self.pack = pack
        self.geometry = geometry
        let packID = pack.id
        _records = Query(filter: #Predicate<ReviewRecord> { $0.packID == packID })
    }

    var body: some View {
        let mastery = Dictionary(records.map { ($0.regionID, Mastery($0.state)) },
                                 uniquingKeysWith: { first, _ in first })

        let isLocked = store.entry(id: pack.id).map(storeService.isLocked) ?? false
        let states = Dictionary(records.map { ($0.regionID, $0.state) }, uniquingKeysWith: { first, _ in first })

        List {
            Section {
                HStack(spacing: 10) {
                    NicheBadge(level: pack.nicheLevel)
                    Spacer()
                    NicheMeter(level: pack.nicheLevel)
                }
                if isLocked {
                    Button {
                        isShowingPaywall = true
                    } label: {
                        Label {
                            VStack(alignment: .leading, spacing: 2) {
                                Text("Unlock \(pack.nicheLevel.title)").font(.headline)
                                Text("Browse for free; unlock the \(pack.nicheLevel.title) level to study and play every pack in it.")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                        } icon: {
                            Image(systemName: "lock.open.fill")
                        }
                    }
                }
            } footer: {
                Text(pack.nicheLevel.tagline)
            }

            Section {
                if pack.showsMap {
                    RegionMapView(
                        pack: pack,
                        geometry: geometry,
                        fill: { (mastery[$0.id] ?? .new).color },
                        onTap: { selectedRegion = $0 }
                    )
                    .frame(height: 320)
                    .listRowInsets(EdgeInsets())
                }

                MasteryLegend(counts: counts(mastery))
            } footer: {
                if pack.showsMap {
                    Text("Tap a region to see its flag.")
                }
            }

            Section("Study") {
                Button {
                    if isLocked {
                        isShowingPaywall = true
                    } else {
                        studyRequest = StudyLaunch(pack: pack, regions: pack.regions)
                    }
                } label: {
                    Label {
                        VStack(alignment: .leading) {
                            Text("Flashcards").foregroundStyle(.primary)
                            Text(studySummary(states: states)).font(.caption).foregroundStyle(.secondary)
                        }
                    } icon: {
                        Image(systemName: "rectangle.on.rectangle.angled")
                    }
                }
            }

            Section("Play") {
                ForEach(pack.gameModes) { mode in
                    Button {
                        if isLocked {
                            isShowingPaywall = true
                        } else {
                            quizRequest = QuizRequest(pack: pack, mode: mode)
                        }
                    } label: {
                        Label {
                            VStack(alignment: .leading) {
                                Text(mode.title).foregroundStyle(.primary)
                                Text(mode.subtitle).font(.caption).foregroundStyle(.secondary)
                            }
                        } icon: {
                            Image(systemName: mode.symbol)
                        }
                    }
                }
            }

            let notes = [pack.disputedNote, pack.flagNote].compactMap { $0 }
            if !notes.isEmpty {
                Section {
                    ForEach(notes, id: \.self) { note in
                        Label(note, systemImage: "info.circle")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }
            }

            Section {
                LazyVGrid(columns: columns, spacing: 10) {
                    ForEach(sortedRegions(mastery)) { region in
                        FlagTile(packID: pack.id, region: region, mastery: mastery[region.id] ?? .new) {
                            selectedRegion = region
                        }
                    }
                }
                .padding(.vertical, 4)
            } header: {
                HStack {
                    Text("Flags")
                    Spacer()
                    Picker("Sort", selection: $sort) {
                        ForEach(Sort.allCases) { Text($0.rawValue).tag($0) }
                    }
                    .pickerStyle(.menu)
                    .textCase(nil)
                }
            }

            Section("Sources") {
                ForEach(pack.attribution, id: \.self) { line in
                    Text(line).font(.footnote).foregroundStyle(.secondary)
                }
            }
        }
        .navigationTitle(pack.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Menu {
                    if pack.showsMap {
                        Button("Share mastery map", systemImage: "square.and.arrow.up") {
                            isSharing = true
                        }
                    }
                    Button("Reset progress", systemImage: "arrow.counterclockwise", role: .destructive) {
                        isConfirmingReset = true
                    }
                } label: {
                    Image(systemName: "ellipsis.circle")
                }
                .accessibilityLabel("More")
            }
        }
        .confirmationDialog("Reset progress for \(pack.title)?", isPresented: $isConfirmingReset, titleVisibility: .visible) {
            Button("Reset progress", role: .destructive) {
                ProgressStore.resetProgress(forPack: pack.id, in: context)
            }
        } message: {
            Text("Your favourites are kept.")
        }
        .sheet(item: $selectedRegion) { region in
            RegionDetailView(pack: pack, geometry: geometry, region: region)
        }
        .quizLauncher($quizRequest)
        .fullScreenCover(item: $studyRequest) { launch in
            StudyView(launch: launch)
        }
        .sheet(isPresented: $isShowingPaywall) {
            PaywallView(level: pack.nicheLevel)
        }
        .sheet(isPresented: $isSharing) {
            ShareMasterySheet(pack: pack, geometry: geometry, mastery: mastery)
        }
    }

    private func studySummary(states: [String: ReviewState]) -> String {
        let due = StudyDeck.dueCount(regions: pack.regions, states: states)
        let new = pack.regions.filter { states[$0.id]?.lastReviewed == nil }.count
        switch (due, new) {
        case (0, 0): return "All caught up. Review upcoming cards."
        case (0, _): return "\(new) new"
        case (_, 0): return "\(due) due for review"
        default: return "\(due) due · \(new) new"
        }
    }

    private func counts(_ mastery: [String: Mastery]) -> [Mastery: Int] {
        var counts = Dictionary(uniqueKeysWithValues: Mastery.allCases.map { ($0, 0) })
        for region in pack.regions {
            counts[mastery[region.id] ?? .new, default: 0] += 1
        }
        return counts
    }

    private func sortedRegions(_ mastery: [String: Mastery]) -> [Region] {
        switch sort {
        case .name:
            return pack.regions
        case .nicheness:
            return pack.regions.sorted {
                ($0.niche ?? Double($0.difficulty) * 30, $0.name) < ($1.niche ?? Double($1.difficulty) * 30, $1.name)
            }
        case .progress:
            return pack.regions.sorted {
                let a = mastery[$0.id] ?? .new, b = mastery[$1.id] ?? .new
                return a == b ? $0.name < $1.name : a < b
            }
        }
    }
}

private struct MasteryLegend: View {
    let counts: [Mastery: Int]

    var body: some View {
        HStack {
            ForEach(Mastery.allCases, id: \.self) { level in
                HStack(spacing: 6) {
                    RoundedRectangle(cornerRadius: 3)
                        .fill(level.color)
                        .overlay { RoundedRectangle(cornerRadius: 3).strokeBorder(MapPalette.border.opacity(0.4)) }
                        .frame(width: 14, height: 14)
                    VStack(alignment: .leading, spacing: 0) {
                        Text("\(counts[level] ?? 0)").font(.subheadline.bold().monospacedDigit())
                        Text(level.title).font(.caption2).foregroundStyle(.secondary)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityElement(children: .combine)
            }
        }
    }
}
