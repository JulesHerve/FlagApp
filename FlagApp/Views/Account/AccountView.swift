import SwiftData
import SwiftUI

/// The Account tab: sign in, profile, stats and credits.
struct AccountView: View {
    @Environment(AuthService.self) private var auth
    @Query private var records: [ReviewRecord]
    @Query private var results: [QuizResultRecord]
    @Query private var favorites: [FavoriteFlag]
    @State private var isConfirmingDelete = false

    var body: some View {
        NavigationStack {
            List {
                if let account = auth.account {
                    profileSection(account)
                } else {
                    SignInSection()
                }

                Section("Your stats") {
                    LabeledContent("Flags studied", value: "\(records.filter { $0.lastReviewed != nil }.count)")
                    LabeledContent("Flags mastered", value: "\(records.filter { Mastery($0.state) == .mastered }.count)")
                    LabeledContent("Quizzes played", value: "\(results.count)")
                    LabeledContent("Favourites", value: "\(favorites.count)")
                }

                Section {
                    NavigationLink("Data sources & licences") { CreditsView() }
                } footer: {
                    Text("Progress and favourites are stored on this device.")
                }
            }
            .navigationTitle("Account")
            .alert("Something went wrong", isPresented: errorBinding) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(auth.errorMessage ?? "")
            }
            .confirmationDialog("Delete your account?", isPresented: $isConfirmingDelete, titleVisibility: .visible) {
                Button("Delete account", role: .destructive) {
                    Task { await auth.deleteAccount() }
                }
            } message: {
                Text("This permanently deletes your sign-in. Progress on this device is kept.")
            }
        }
    }

    private var errorBinding: Binding<Bool> {
        Binding(
            get: { auth.errorMessage != nil },
            set: { if !$0 { auth.errorMessage = nil } }
        )
    }

    @ViewBuilder
    private func profileSection(_ account: AuthService.Account) -> some View {
        Section {
            HStack(spacing: 14) {
                Image(systemName: "person.crop.circle.fill")
                    .font(.system(size: 44))
                    .foregroundStyle(.tint)
                VStack(alignment: .leading, spacing: 2) {
                    Text(account.displayName ?? account.email ?? "Signed in")
                        .font(.headline)
                    if account.displayName != nil, let email = account.email {
                        Text(email).font(.subheadline).foregroundStyle(.secondary)
                    }
                    Text("Signed in with \(account.providerDescription)")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }
            .padding(.vertical, 4)
        }

        Section {
            Button("Sign out") { auth.signOut() }
            Button("Delete account", role: .destructive) { isConfirmingDelete = true }
        }
    }
}

private struct CreditsView: View {
    var body: some View {
        List {
            Section("Map data") {
                Text("Boundaries from Natural Earth (naturalearthdata.com), public domain.")
            }
            Section("Flags") {
                Text("Country and territory flags from hampusborgos/country-flags, sourced from Wikimedia Commons and in the public domain.")
                Text("Subdivision flags from amckenna41/iso3166-flags, collected from Wikimedia Commons; licences vary by file. A few flags are loaded from Wikimedia Commons via Wikidata.")
            }
            Section("Disputed territories") {
                Text("Borders follow Natural Earth's de facto boundaries. Showing a territory or flag is not an endorsement of any claim.")
            }
        }
        .navigationTitle("Data sources")
    }
}
