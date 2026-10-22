import SwiftData
import SwiftUI

/// A request to open the quiz setup sheet for a pack.
struct QuizRequest: Identifiable {
    let id = UUID()
    let pack: Pack
    var mode: GameMode = .flagToName
    var favoritesOnly = false
}

/// A configured quiz, ready to play.
struct QuizLaunch: Identifiable {
    let id = UUID()
    let pack: Pack
    let config: QuizConfig
    let regions: [Region]
}

extension View {
    /// Presents quiz setup when `request` is set, then the quiz itself full screen.
    func quizLauncher(_ request: Binding<QuizRequest?>) -> some View {
        modifier(QuizLauncherModifier(request: request))
    }
}

private struct QuizLauncherModifier: ViewModifier {
    @Binding var request: QuizRequest?

    @Environment(PackStore.self) private var store
    @Environment(StoreService.self) private var storeService
    @Environment(\.modelContext) private var context
    @State private var pending: QuizLaunch?
    @State private var active: QuizLaunch?

    func body(content: Content) -> some View {
        content
            .sheet(item: $request, onDismiss: startPending) { request in
                if store.entry(id: request.pack.id).map(storeService.isLocked) ?? false {
                    PaywallView(level: request.pack.nicheLevel)
                } else {
                    setup(for: request)
                }
            }
            .fullScreenCover(item: $active) { launch in
                QuizView(launch: launch, geometry: store.geometry(for: launch.pack))
            }
    }

    private func setup(for request: QuizRequest) -> some View {
        let favoriteIDs = favoriteRegionIDs(in: request.pack)
        return QuizSetupView(
            pack: request.pack,
            mode: request.mode,
            favoriteCount: favoriteIDs.count,
            favoritesOnly: request.favoritesOnly
        ) { config in
            let regions = config.favoritesOnly
                ? request.pack.regions.filter { favoriteIDs.contains($0.id) }
                : request.pack.regions
            pending = QuizLaunch(pack: request.pack, config: config,
                                 regions: regions.isEmpty ? request.pack.regions : regions)
            self.request = nil
        }
    }

    private func startPending() {
        guard let pending else { return }
        self.pending = nil
        active = pending
    }

    private func favoriteRegionIDs(in pack: Pack) -> Set<String> {
        let packID = pack.id
        let descriptor = FetchDescriptor<FavoriteFlag>(predicate: #Predicate { $0.packID == packID })
        return Set(((try? context.fetch(descriptor)) ?? []).map(\.regionID))
    }
}
