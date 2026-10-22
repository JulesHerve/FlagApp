import GoogleSignIn
import SwiftData
import SwiftUI

@main
struct FlagAppApp: App {
    private let container: ModelContainer
    @State private var packStore: PackStore
    @State private var auth: AuthService
    @State private var sync: SyncService
    @State private var activity: ActivityCenter
    @State private var store = StoreService()
    @State private var router = AppRouter()

    init() {
        AuthService.configureFirebaseIfAvailable()
        let container: ModelContainer
        do {
            container = try ModelContainer(for: Schema(AppSchema.models))
        } catch {
            fatalError("Couldn't open the progress database: \(error)")
        }
        let packStore = PackStore()
        let sync = SyncService(container: container)
        self.container = container
        _packStore = State(initialValue: packStore)
        _auth = State(initialValue: AuthService())
        _sync = State(initialValue: sync)
        _activity = State(initialValue: ActivityCenter(packStore: packStore, sync: sync))
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(packStore)
                .environment(auth)
                .environment(sync)
                .environment(activity)
                .environment(store)
                .environment(router)
                .onOpenURL { url in
                    if !router.handle(url) {
                        GIDSignIn.sharedInstance.handle(url)
                    }
                }
        }
        .modelContainer(container)
    }
}

/// App-wide navigation that can be triggered from outside a view, e.g. widget links.
@MainActor
@Observable
final class AppRouter {
    enum Tab: Hashable { case learn, favourites, progress, account }

    var selectedTab = Tab.learn
    /// A flag to show in a detail sheet.
    var presentedRegion: RegionRef?

    /// Handles `flagapp://flag/<packID>/<regionID>`. Returns false for other URLs.
    func handle(_ url: URL) -> Bool {
        guard url.scheme == "flagapp" else { return false }
        let parts = url.pathComponents.filter { $0 != "/" }
        if url.host == "flag", parts.count == 2 {
            selectedTab = .learn
            presentedRegion = RegionRef(packID: parts[0], regionID: parts[1])
        }
        return true
    }
}
