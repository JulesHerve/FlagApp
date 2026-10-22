import SwiftUI

struct RootView: View {
    var body: some View {
        TabView {
            PacksView()
                .tabItem { Label("Learn", systemImage: "map") }
            FavoritesView()
                .tabItem { Label("Favourites", systemImage: "star") }
            AccountView()
                .tabItem { Label("Account", systemImage: "person.crop.circle") }
        }
    }
}

#Preview {
    RootView()
        .environment(PackStore())
        .environment(AuthService())
        .modelContainer(for: [FavoriteFlag.self, ReviewRecord.self, QuizResultRecord.self], inMemory: true)
}
