import SwiftData
import SwiftUI

/// The Account tab: sign in and sync, reminders, purchases and credits.
struct AccountView: View {
    @Environment(AuthService.self) private var auth
    @Environment(SyncService.self) private var sync
    @Environment(StoreService.self) private var store
    @Environment(ActivityCenter.self) private var activity
    @Environment(\.modelContext) private var context
    @State private var isConfirmingDelete = false
    @State private var isShowingPaywall = false

    var body: some View {
        NavigationStack {
            List {
                if let account = auth.account {
                    profileSection(account)
                } else {
                    SignInSection()
                }

                ReminderSection()

                Section("Purchases") {
                    ForEach(NicheLevel.allCases.filter { $0 != .mainstream }) { level in
                        HStack {
                            Label(level.title, systemImage: level.symbol)
                                .foregroundStyle(level.color)
                            Spacer()
                            if store.isUnlocked(level) {
                                Image(systemName: "checkmark.seal.fill")
                                    .foregroundStyle(MapPalette.correct)
                                    .accessibilityLabel("Unlocked")
                            } else {
                                Image(systemName: "lock.fill")
                                    .foregroundStyle(.secondary)
                                    .accessibilityLabel("Locked")
                            }
                        }
                    }
                    if !store.ownsEverything {
                        Button {
                            isShowingPaywall = true
                        } label: {
                            Label("Go deeper: unlock levels", systemImage: "lock.open.fill")
                        }
                    }
                    Button("Restore Purchases") {
                        Task { await store.restore() }
                    }
                }

                Section("About") {
                    NavigationLink("Data sources & licences") { CreditsView() }
                    Link("Privacy Policy", destination: AppLinks.privacyPolicy)
                    Link("Terms of Use", destination: AppLinks.termsOfUse)
                    Link("Support", destination: AppLinks.support)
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
                    Task {
                        await auth.deleteAccount { uid in
                            try await sync.deleteRemoteData(uid: uid)
                        }
                    }
                }
            } message: {
                Text("This permanently deletes your account and the progress synced to it. Progress on this device is kept.")
            }
            .sheet(isPresented: $isShowingPaywall) {
                PaywallView()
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

            HStack {
                SyncStatusLabel(status: sync.status)
                Spacer()
                Button("Sync now") {
                    Task { await sync.syncNow() }
                }
                .disabled(sync.status == .syncing)
            }
        } footer: {
            Text("Progress, favourites and achievements are synced to your account.")
        }

        Section {
            Button("Sign out") { auth.signOut() }
            Button("Delete account", role: .destructive) { isConfirmingDelete = true }
        } footer: {
            if account.providers.contains("apple.com") {
                Text("Deleting asks you to confirm with Apple once more, so your Sign in with Apple link can be removed.")
            }
        }
    }
}

private struct SyncStatusLabel: View {
    let status: SyncService.Status

    var body: some View {
        switch status {
        case .signedOut:
            Label("Not syncing", systemImage: "icloud.slash")
                .foregroundStyle(.secondary)
        case .syncing:
            Label("Syncing…", systemImage: "arrow.triangle.2.circlepath.icloud")
        case .synced(let date):
            Label {
                Text("Synced \(date, format: .relative(presentation: .named))")
            } icon: {
                Image(systemName: "checkmark.icloud")
            }
            .foregroundStyle(MapPalette.correct)
        case .failed(let message):
            Label(message, systemImage: "exclamationmark.icloud")
                .foregroundStyle(MapPalette.wrong)
                .lineLimit(2)
        }
    }
}

/// Daily reminder on/off and time.
private struct ReminderSection: View {
    @Environment(ActivityCenter.self) private var activity
    @Environment(\.modelContext) private var context
    @AppStorage(ReminderScheduler.Keys.enabled) private var isEnabled = false
    @AppStorage(ReminderScheduler.Keys.hour) private var hour = ReminderScheduler.defaultHour
    @AppStorage(ReminderScheduler.Keys.minute) private var minute = 0
    @State private var isDenied = false

    private var time: Binding<Date> {
        Binding(
            get: { Calendar.current.date(bySettingHour: hour, minute: minute, second: 0, of: .now) ?? .now },
            set: { date in
                let components = Calendar.current.dateComponents([.hour, .minute], from: date)
                hour = components.hour ?? ReminderScheduler.defaultHour
                minute = components.minute ?? 0
                reschedule()
            }
        )
    }

    var body: some View {
        Section {
            Toggle("Daily reminder", isOn: Binding(
                get: { isEnabled },
                set: { enabled in
                    Task {
                        if enabled {
                            let granted = await ReminderScheduler.requestAuthorization()
                            isDenied = !granted
                            isEnabled = granted
                        } else {
                            isEnabled = false
                        }
                        await activity.refreshReminders(in: context)
                    }
                }
            ))
            if isEnabled {
                DatePicker("Time", selection: time, displayedComponents: .hourAndMinute)
            }
        } header: {
            Text("Reminders")
        } footer: {
            if isDenied {
                Text("Notifications are turned off for FlagApp. You can allow them in Settings.")
            } else {
                Text("A nudge to play the daily challenge. Skipped on days you've already practised.")
            }
        }
    }

    private func reschedule() {
        Task { await activity.refreshReminders(in: context) }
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
