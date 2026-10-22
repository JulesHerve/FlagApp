import SwiftData
import SwiftUI

/// The Learn tab: every pack in the catalog, grouped by category.
struct PacksView: View {
    @Environment(PackStore.self) private var store
    @Query private var records: [ReviewRecord]
    @State private var searchText = ""

    var body: some View {
        let progress = progressByPack()

        NavigationStack {
            List {
                ForEach(store.catalog.sections) { section in
                    let entries = section.packs.filter(matchesSearch)
                    if !entries.isEmpty {
                        Section {
                            ForEach(entries) { entry in
                                if entry.available {
                                    NavigationLink(value: entry.id) {
                                        PackRow(entry: entry, progress: progress[entry.id] ?? 0)
                                    }
                                } else {
                                    PackRow(entry: entry, progress: nil)
                                }
                            }
                        } header: {
                            Label(section.title, systemImage: section.symbol)
                        }
                    }
                }
            }
            .navigationTitle("Learn")
            .searchable(text: $searchText, prompt: "Search packs")
            .navigationDestination(for: String.self) { packID in
                PackDetailView(packID: packID)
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
        for section in store.catalog.sections {
            for entry in section.packs {
                guard let total = entry.regionCount, total > 0 else { continue }
                result[entry.id] = Double(familiar[entry.id] ?? 0) / Double(total)
            }
        }
        return result
    }
}

private struct PackRow: View {
    let entry: Catalog.Entry
    /// `nil` for packs that aren't available yet.
    let progress: Double?

    var body: some View {
        HStack(spacing: 12) {
            PackIcon(country: entry.country, available: entry.available)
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
            if let count = entry.regionCount {
                Text("\(count)")
                    .font(.subheadline.monospacedDigit())
                    .foregroundStyle(.secondary)
                    .accessibilityLabel("\(count) flags")
            }
        }
        .padding(.vertical, 4)
    }
}

private struct PackIcon: View {
    let country: String?
    let available: Bool

    var body: some View {
        Group {
            if let country {
                FlagImage(.asset(country.lowercased()), cornerRadius: 3)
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
