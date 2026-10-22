import SwiftData
import SwiftUI

/// The Favourites tab: starred flags grouped by pack, with a practise button for each.
struct FavoritesView: View {
    private struct Selection: Identifiable {
        let pack: Pack
        let region: Region
        var id: String { RegionRef(packID: pack.id, regionID: region.id).key }
    }

    private struct FavoriteGroup: Identifiable {
        let pack: Pack
        let regions: [Region]
        var id: String { pack.id }
    }

    @Environment(PackStore.self) private var store
    @Query(sort: \FavoriteFlag.createdAt, order: .reverse) private var favorites: [FavoriteFlag]
    @State private var selection: Selection?
    @State private var quizRequest: QuizRequest?

    private let columns = [GridItem(.adaptive(minimum: 96), spacing: 10)]

    var body: some View {
        NavigationStack {
            Group {
                if favorites.isEmpty {
                    ContentUnavailableView(
                        "No favourites yet",
                        systemImage: "star",
                        description: Text("Tap the star on any flag to save it here, then practise just your favourites.")
                    )
                } else {
                    List {
                        ForEach(groups) { group in
                            Section {
                                LazyVGrid(columns: columns, spacing: 10) {
                                    ForEach(group.regions) { region in
                                        FlagTile(packID: group.pack.id, region: region) {
                                            selection = Selection(pack: group.pack, region: region)
                                        }
                                    }
                                }
                                .padding(.vertical, 4)
                            } header: {
                                HStack {
                                    Text(group.pack.title)
                                    Spacer()
                                    Button("Practise", systemImage: "play.fill") {
                                        quizRequest = QuizRequest(pack: group.pack, favoritesOnly: true)
                                    }
                                    .font(.caption.bold())
                                    .textCase(nil)
                                }
                            }
                        }
                    }
                }
            }
            .navigationTitle("Favourites")
            .sheet(item: $selection) { selection in
                RegionDetailView(pack: selection.pack, geometry: store.geometry(for: selection.pack), region: selection.region)
            }
            .quizLauncher($quizRequest)
        }
    }

    /// Favourites grouped by pack, in catalog order.
    private var groups: [FavoriteGroup] {
        let byPack = Dictionary(grouping: favorites, by: \.packID)
        return store.availablePackIDs.compactMap { packID in
            guard let favorites = byPack[packID], let pack = store.pack(id: packID) else { return nil }
            let regions = favorites.compactMap { pack.region(id: $0.regionID) }
            return regions.isEmpty ? nil : FavoriteGroup(pack: pack, regions: regions)
        }
    }
}
