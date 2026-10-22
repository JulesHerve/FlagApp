import StoreKit
import SwiftUI

/// The nicheness ladder: each level is its own purchase, more niche (and pricier) than the
/// last, or "Everything" unlocks them all.
struct PaywallView: View {
    /// The level the user was trying to open, highlighted on the ladder.
    var level: NicheLevel?

    @Environment(StoreService.self) private var store
    @Environment(PackStore.self) private var packs
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 20) {
                    VStack(spacing: 8) {
                        Image(systemName: "sparkle.magnifyingglass")
                            .font(.system(size: 52))
                            .foregroundStyle(NicheLevel.ultraNiche.color)
                            .padding(.top, 16)
                        Text("How niche can you go?")
                            .font(.largeTitle.bold())
                        Text("Every level is more niche than the last. Unlock one at a time, or everything at once. No subscription.")
                            .foregroundStyle(.secondary)
                    }
                    .multilineTextAlignment(.center)

                    VStack(spacing: 12) {
                        ForEach(NicheLevel.allCases) { level in
                            LevelCard(level: level, isHighlighted: level == self.level,
                                      packCount: packs.availableEntries(at: level).count,
                                      flagCount: packs.availableEntries(at: level).compactMap(\.regionCount).reduce(0, +))
                        }
                    }

                    everythingCard

                    if !store.ownsEverything {
                        Button("Restore Purchases") {
                            Task { await store.restore() }
                        }
                        .font(.subheadline)
                    }

                    Text("Payment is charged to your Apple Account. Mainstream packs, the daily challenge and the flag of the day stay free.")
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
            .onChange(of: store.ownedProductIDs) { _, _ in
                if let level, store.isUnlocked(level) { dismiss() }
            }
        }
    }

    private var everythingCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Image(systemName: "crown.fill")
                    .foregroundStyle(.yellow)
                Text("Everything").font(.headline)
                Spacer()
                if store.ownsEverything {
                    Image(systemName: "checkmark.seal.fill").foregroundStyle(MapPalette.correct)
                }
            }
            Text("Every level, from Off the Beaten Track to Ultra Niche, plus every pack added later.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
            if !store.ownsEverything {
                PurchaseButton(product: store.everythingProduct, prominent: true)
            }
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 16))
    }
}

/// One rung of the ladder.
private struct LevelCard: View {
    let level: NicheLevel
    let isHighlighted: Bool
    let packCount: Int
    let flagCount: Int

    @Environment(StoreService.self) private var store

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(alignment: .firstTextBaseline) {
                Label(level.title, systemImage: level.symbol)
                    .font(.headline)
                    .foregroundStyle(level.color)
                Spacer()
                NicheMeter(level: level)
            }
            Text(level.tagline)
                .font(.subheadline)
            Text("\(packCount) pack\(packCount == 1 ? "" : "s") · \(flagCount.formatted()) flags")
                .font(.caption)
                .foregroundStyle(.secondary)
            if level == .mainstream {
                Label("Free", systemImage: "gift.fill")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(MapPalette.correct)
            } else if store.isUnlocked(level) {
                Label("Unlocked", systemImage: "checkmark.seal.fill")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(MapPalette.correct)
            } else {
                PurchaseButton(product: store.product(for: level), prominent: isHighlighted)
            }
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 16))
        .overlay {
            if isHighlighted {
                RoundedRectangle(cornerRadius: 16).strokeBorder(level.color, lineWidth: 2)
            }
        }
    }
}

private struct PurchaseButton: View {
    let product: Product?
    let prominent: Bool

    @Environment(StoreService.self) private var store

    var body: some View {
        Button {
            if let product {
                Task { await store.purchase(product) }
            }
        } label: {
            Group {
                if let product, store.purchasingProductID == product.id {
                    ProgressView()
                } else if let product {
                    Text("Unlock for \(product.displayPrice)")
                } else {
                    Text("Unavailable right now")
                }
            }
            .font(.subheadline.weight(.semibold))
            .frame(maxWidth: .infinity)
        }
        .modifier(PurchaseButtonStyle(prominent: prominent))
        .disabled(product == nil || store.purchasingProductID != nil)
    }
}

private struct PurchaseButtonStyle: ViewModifier {
    let prominent: Bool

    @ViewBuilder
    func body(content: Content) -> some View {
        if prominent {
            content.buttonStyle(.borderedProminent).controlSize(.large)
        } else {
            content.buttonStyle(.bordered).controlSize(.large)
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
