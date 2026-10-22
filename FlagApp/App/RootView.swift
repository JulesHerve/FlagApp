import SwiftData
import SwiftUI

struct RootView: View {
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.modelContext) private var context
    @Environment(PackStore.self) private var packStore
    @Environment(AuthService.self) private var auth
    @Environment(SyncService.self) private var sync
    @Environment(ActivityCenter.self) private var activity
    @Environment(StoreService.self) private var store
    @Environment(AppRouter.self) private var router

    var body: some View {
        @Bindable var router = router

        TabView(selection: $router.selectedTab) {
            PacksView()
                .tabItem { Label("Learn", systemImage: "map") }
                .tag(AppRouter.Tab.learn)
            FavoritesView()
                .tabItem { Label("Favourites", systemImage: "star") }
                .tag(AppRouter.Tab.favourites)
            ProgressTab()
                .tabItem { Label("Progress", systemImage: "chart.bar.fill") }
                .tag(AppRouter.Tab.progress)
            AccountView()
                .tabItem { Label("Account", systemImage: "person.crop.circle") }
                .tag(AppRouter.Tab.account)
        }
        .overlay(alignment: .top) {
            if let achievement = activity.pendingAnnouncements.first {
                AchievementBanner(achievement: achievement)
                    .id(achievement.id)
                    .transition(.move(edge: .top).combined(with: .opacity))
                    .onTapGesture { activity.dismissAnnouncement() }
                    .task(id: achievement.id) {
                        try? await Task.sleep(for: .seconds(3.5))
                        withAnimation { activity.dismissAnnouncement() }
                    }
            }
        }
        .animation(.spring, value: activity.pendingAnnouncements.first?.id)
        .sheet(item: $router.presentedRegion) { ref in
            if let pack = packStore.pack(id: ref.packID), let region = pack.region(id: ref.regionID) {
                RegionDetailView(pack: pack, geometry: packStore.geometry(for: pack), region: region)
            } else {
                ContentUnavailableView("Flag not found", systemImage: "flag.slash")
            }
        }
        .task(id: auth.account?.uid) {
            await sync.accountChanged(uid: auth.account?.uid)
        }
        .onChange(of: scenePhase) { _, phase in
            guard phase == .active else { return }
            Task {
                await sync.syncNow()
                await store.refreshEntitlements()
                await activity.refreshReminders(in: context)
            }
        }
    }
}

private struct AchievementBanner: View {
    let achievement: Achievement

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: achievement.symbol)
                .font(.title2)
                .foregroundStyle(.yellow)
                .frame(width: 44, height: 44)
                .background(Color.yellow.opacity(0.2), in: Circle())
            VStack(alignment: .leading, spacing: 2) {
                Text("Achievement unlocked")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                Text(achievement.title).font(.headline)
                Text(achievement.detail).font(.caption).foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding(12)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 16))
        .shadow(color: .black.opacity(0.15), radius: 10, y: 4)
        .padding(.horizontal)
        .accessibilityElement(children: .combine)
    }
}
