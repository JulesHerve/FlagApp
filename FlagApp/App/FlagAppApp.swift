import GoogleSignIn
import SwiftData
import SwiftUI

@main
struct FlagAppApp: App {
    @State private var packStore = PackStore()
    @State private var auth: AuthService

    init() {
        AuthService.configureFirebaseIfAvailable()
        _auth = State(initialValue: AuthService())
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(packStore)
                .environment(auth)
                .onOpenURL { url in
                    GIDSignIn.sharedInstance.handle(url)
                }
        }
        .modelContainer(for: [FavoriteFlag.self, ReviewRecord.self, QuizResultRecord.self])
    }
}
