import StoreKit
import SwiftData
import SwiftUI

/// The Learn tab: today's challenge and flag, then every pack in the catalog.
struct PacksView: View {
    /// Packs shown per section before "See all".
    static let previewCount = 6

    @Environment(PackStore.self) private var store
    @Query private var records: [ReviewRecord]
    @State private var searchText = ""
    @AppStorage("browseMode") private var browseMode = BrowseMode.category

    var body: some View {
        let progress = progressByPack()

        NavigationStack {
            List {
                if searchText.isEmpty {
                    Section {
                        DailyChallengeCard()
                        FlagOfTheDayCard()
                    } header: {
                        Label("Today", systemImage: "sun.max.fill")
                    }
                }

                Section {
                    Picker("Browse by", selection: $browseMode) {
                        ForEach(BrowseMode.allCases) { Text($0.title).tag($0) }
                    }
                    .pickerStyle(.segmented)
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
                } header: {
                    Text("Browse by")
                } footer: {
                    if browseMode == .nicheness {
                        Text("From flags everyone knows to ones almost nobody does.")
                    }
                }

                ForEach(store.catalog.groups(browseMode)) { group in
                    let entries = group.packs.filter(matchesSearch)
                    if !entries.isEmpty {
                        Section {
                            let shown = searchText.isEmpty ? Array(entries.prefix(Self.previewCount)) : entries
                            ForEach(shown) { entry in
                                PackLink(entry: entry, progress: progress[entry.id])
                            }
                            if shown.count < entries.count {
                                NavigationLink(value: SectionLink(id: group.id)) {
                                    Text("See all \(entries.count) packs")
                                        .foregroundStyle(.tint)
                                }
                            }
                        } header: {
                            GroupHeader(group: group)
                        } footer: {
                            if let level = group.level {
                                Text(level.tagline)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Learn")
            .searchable(text: $searchText, prompt: "Search packs")
            .navigationDestination(for: String.self) { packID in
                PackDetailView(packID: packID)
            }
            .navigationDestination(for: SectionLink.self) { link in
                SectionPacksView(sectionID: link.id, mode: browseMode, progress: progress)
            }
        }
    }

    private func matchesSearch(_ entry: Catalog.Entry) -> Bool {
        searchText.isEmpty
            || entry.title.localizedCaseInsensitiveContains(searchText)
            || (entry.subtitle?.localizedCaseInsensitiveContains(searchText) ?? false)
    }

    /// Fraction of each pack's regions that are at least "familiar".
    private func progressByPack() -> [String: Double] {
        var familiar: [String: Int] = [:]
        for record in records where Mastery(record.state) >= .familiar {
            familiar[record.packID, default: 0] += 1
        }
        var result: [String: Double] = [:]
        for (packID, total) in store.packSizes where total > 0 {
            result[packID] = Double(familiar[packID] ?? 0) / Double(total)
        }
        return result
    }
}

struct SectionLink: Hashable {
    let id: String
}

/// How the Learn tab groups packs.
enum BrowseMode: String, CaseIterable, Identifiable {
    case category
    case nicheness

    var id: String { rawValue }

    var title: String {
        switch self {
        case .category: "Category"
        case .nicheness: "Nicheness"
        }
    }
}

/// A section of the Learn tab: a catalog section, or a nicheness level.
struct PackGroup: Identifiable {
    let id: String
    let title: String
    let symbol: String
    let level: NicheLevel?
    let packs: [Catalog.Entry]
}

extension Catalog {
    func groups(_ mode: BrowseMode) -> [PackGroup] {
        switch mode {
        case .category:
            return sections.map { PackGroup(id: $0.id, title: $0.title, symbol: $0.symbol, level: nil, packs: $0.packs) }
        case .nicheness:
            return NicheLevel.allCases.map { level in
                // Available packs first, each group from most mainstream to most niche.
                let packs = entries.filter { $0.nicheLevel == level }.sorted {
                    ($0.available ? 0 : 1, $0.niche ?? 0, $0.title) < ($1.available ? 0 : 1, $1.niche ?? 0, $1.title)
                }
                return PackGroup(id: "level-\(level.rawValue)", title: level.title, symbol: level.symbol,
                                 level: level, packs: packs)
            }
        }
    }
}

private struct GroupHeader: View {
    let group: PackGroup

    @Environment(StoreService.self) private var storeService

    var body: some View {
        if let level = group.level {
            HStack {
                Label(group.title, systemImage: group.symbol)
                    .foregroundStyle(level.color)
                Spacer()
                if level == .mainstream {
                    Text("Free")
                } else if storeService.isUnlocked(level) {
                    Label("Unlocked", systemImage: "checkmark.seal.fill")
                        .labelStyle(.iconOnly)
                        .foregroundStyle(MapPalette.correct)
                } else if let product = storeService.product(for: level) {
                    Text(product.displayPrice)
                }
            }
        } else {
            Label(group.title, systemImage: group.symbol)
        }
    }
}

/// Every pack in one group of the Learn tab.
struct SectionPacksView: View {
    let sectionID: String
    let mode: BrowseMode
    let progress: [String: Double]

    @Environment(PackStore.self) private var store
    @State private var searchText = ""

    var body: some View {
        let group = store.catalog.groups(mode).first { $0.id == sectionID }
        let entries = (group?.packs ?? []).filter {
            searchText.isEmpty || $0.title.localizedCaseInsensitiveContains(searchText)
        }
        List {
            if let level = group?.level {
                Section {
                    Text(level.tagline)
                        .foregroundStyle(.secondary)
                }
            }
            ForEach(entries) { entry in
                PackLink(entry: entry, progress: progress[entry.id])
            }
        }
        .navigationTitle(group?.title ?? "Packs")
        .searchable(text: $searchText, prompt: "Search")
    }
}

/// A pack row that opens the pack, or a disabled row for packs not built yet.
private struct PackLink: View {
    let entry: Catalog.Entry
    let progress: Double?

    @Environment(StoreService.self) private var storeService

    var body: some View {
        if entry.available {
            NavigationLink(value: entry.id) {
                PackRow(entry: entry, progress: progress ?? 0, isLocked: storeService.isLocked(entry))
            }
        } else {
            PackRow(entry: entry, progress: nil, isLocked: false)
        }
    }
}

private struct PackRow: View {
    let entry: Catalog.Entry
    /// `nil` for packs that aren't available yet.
    let progress: Double?
    let isLocked: Bool

    var body: some View {
        HStack(spacing: 12) {
            PackIcon(flagAsset: entry.countryFlag, available: entry.available)
            VStack(alignment: .leading, spacing: 4) {
                Text(entry.title)
                    .font(.headline)
                    .foregroundStyle(entry.available ? Color.primary : Color.secondary)
                if let subtitle = entry.subtitle {
                    Text(subtitle)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .lineLimit(2)
                }
                if let progress {
                    ProgressView(value: progress)
                        .tint(Mastery.familiar.color)
                        .accessibilityLabel("\(Int(progress * 100)) percent learned")
                } else {
                    Text("Coming soon")
                        .font(.caption.weight(.semibold))
                        .padding(.horizontal, 8)
                        .padding(.vertical, 2)
                        .background(.quaternary, in: Capsule())
                }
            }
            Spacer(minLength: 0)
            VStack(alignment: .trailing, spacing: 6) {
                if isLocked {
                    Image(systemName: "lock.fill")
                        .foregroundStyle(.secondary)
                        .accessibilityLabel("Locked")
                } else if let count = entry.regionCount {
                    Text("\(count)")
                        .font(.subheadline.monospacedDigit())
                        .foregroundStyle(.secondary)
                        .accessibilityLabel("\(count) flags")
                }
                NicheMeter(level: entry.nicheLevel, pipSize: 4)
            }
        }
        .padding(.vertical, 4)
    }
}

private struct PackIcon: View {
    let flagAsset: String?
    let available: Bool

    var body: some View {
        Group {
            if let flagAsset {
                FlagImage(.asset(flagAsset), cornerRadius: 3)
            } else {
                Image(systemName: "globe")
                    .font(.title2)
                    .foregroundStyle(.tint)
            }
        }
        .frame(width: 44, height: 32)
        .opacity(available ? 1 : 0.5)
    }
}
