import StoreKit
import SwiftUI

/// Explains and sells the "All Packs" unlock.
struct PaywallView: View {
    @Environment(StoreService.self) private var store
    @Environment(PackStore.self) private var packs
    @Environment(\.dismiss) private var dismiss

    private var premiumCount: Int {
        packs.catalog.sections.flatMap(\.packs).filter { $0.available && ($0.premium ?? false) }.count
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 24) {
                    Image(systemName: "flag.2.crossed.fill")
                        .font(.system(size: 56))
                        .foregroundStyle(.tint)
                        .padding(.top, 24)
                    VStack(spacing: 8) {
                        Text("Unlock All Packs")
                            .font(.largeTitle.bold())
                        Text("One purchase, yours forever. No subscription.")
                            .foregroundStyle(.secondary)
                    }
                    .multilineTextAlignment(.center)

                    VStack(alignment: .leading, spacing: 16) {
                        benefit("map.fill", "\(premiumCount) more map packs",
                                "States, provinces, regions and more from around the world.")
                        benefit("building.columns.fill", "Historical flags",
                                "Former countries and flags from history.")
                        benefit("rectangle.on.rectangle.angled", "Every game mode and flashcards",
                                "For every pack, including future ones.")
                        benefit("heart.fill", "Support independent development",
                                "Thank you!")
                    }
                    .padding()
                    .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 16))

                    if store.hasFullAccess {
                        Label("Unlocked. Thank you!", systemImage: "checkmark.seal.fill")
                            .font(.headline)
                            .foregroundStyle(MapPalette.correct)
                    } else {
                        Button {
                            Task { await store.purchase() }
                        } label: {
                            Group {
                                if store.isPurchasing {
                                    ProgressView()
                                } else if let product = store.product {
                                    Text("Unlock for \(product.displayPrice)")
                                } else {
                                    Text("Unavailable right now")
                                }
                            }
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.borderedProminent)
                        .controlSize(.large)
                        .disabled(store.product == nil || store.isPurchasing)

                        Button("Restore Purchases") {
                            Task { await store.restore() }
                        }
                        .font(.subheadline)
                    }

                    Text("Payment is charged to your Apple Account. Free packs and the daily challenge stay free.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                    HStack(spacing: 16) {
                        Link("Privacy Policy", destination: AppLinks.privacyPolicy)
                        Link("Terms of Use", destination: AppLinks.termsOfUse)
                    }
                    .font(.footnote)
                }
                .padding()
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") { dismiss() }
                }
            }
            .alert("Purchase problem", isPresented: Binding(
                get: { store.errorMessage != nil },
                set: { if !$0 { store.errorMessage = nil } }
            )) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(store.errorMessage ?? "")
            }
            .onChange(of: store.hasFullAccess) { _, unlocked in
                if unlocked { dismiss() }
            }
        }
    }

    private func benefit(_ symbol: String, _ title: String, _ detail: String) -> some View {
        HStack(alignment: .top, spacing: 14) {
            Image(systemName: symbol)
                .font(.title2)
                .foregroundStyle(.tint)
                .frame(width: 32)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.headline)
                Text(detail).font(.subheadline).foregroundStyle(.secondary)
            }
        }
    }
}

/// URLs the App Store requires the app to link to. Host `docs/privacy-policy.md` and
/// `docs/terms-of-use.md` (e.g. with GitHub Pages) and update these.
enum AppLinks {
    static let privacyPolicy = URL(string: "https://julesherve.github.io/flagapp/privacy-policy")!
    static let termsOfUse = URL(string: "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/")!
    static let support = URL(string: "https://github.com/julesherve/flagapp/issues")!
}
