import Foundation
import Observation
import StoreKit

/// One-off purchases, one per nicheness level: the deeper the level, the more niche its
/// packs (and the higher its price). Mainstream packs and the daily challenge are free;
/// "Everything" unlocks every level, including packs added later.
@MainActor
@Observable
final class StoreService {
    /// Unlocks every level. (Kept from when there was a single "All Packs" purchase.)
    static let everythingProductID = "com.julesherve.flagapp.allpacks"

    /// The purchase that unlocks a level; nil for the free Mainstream level.
    nonisolated static func productID(for level: NicheLevel) -> String? {
        level == .mainstream ? nil : "com.julesherve.flagapp.level\(level.rawValue)"
    }

    nonisolated static var allProductIDs: [String] {
        NicheLevel.allCases.compactMap(productID(for:)) + [everythingProductID]
    }

    /// Whether `owned` product IDs unlock a level.
    nonisolated static func isUnlocked(_ level: NicheLevel, owned: Set<String>) -> Bool {
        guard let id = productID(for: level) else { return true }
        return owned.contains(id) || owned.contains(everythingProductID)
    }

    private(set) var products: [String: Product] = [:]
    private(set) var ownedProductIDs: Set<String> = []
    private(set) var purchasingProductID: String?
    private(set) var isLoading = false
    var errorMessage: String?

    @ObservationIgnored private var updates: Task<Void, Never>?

    init() {
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                if case .verified(let transaction) = result {
                    await transaction.finish()
                }
                await self?.refreshEntitlements()
            }
        }
        Task { await load() }
    }

    var ownsEverything: Bool {
        NicheLevel.allCases.allSatisfy { isUnlocked($0) }
    }

    func isUnlocked(_ level: NicheLevel) -> Bool {
        Self.isUnlocked(level, owned: ownedProductIDs)
    }

    func isLocked(_ entry: Catalog.Entry) -> Bool {
        !isUnlocked(entry.nicheLevel)
    }

    func product(for level: NicheLevel) -> Product? {
        Self.productID(for: level).flatMap { products[$0] }
    }

    var everythingProduct: Product? { products[Self.everythingProductID] }

    func load() async {
        isLoading = true
        defer { isLoading = false }
        do {
            let loaded = try await Product.products(for: Self.allProductIDs)
            products = Dictionary(loaded.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        } catch {
            errorMessage = error.localizedDescription
        }
        await refreshEntitlements()
    }

    func refreshEntitlements() async {
        var owned: Set<String> = []
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result, transaction.revocationDate == nil {
                owned.insert(transaction.productID)
            }
        }
        ownedProductIDs = owned
    }

    func purchase(_ product: Product) async {
        guard purchasingProductID == nil else { return }
        purchasingProductID = product.id
        defer { purchasingProductID = nil }
        do {
            switch try await product.purchase() {
            case .success(let verification):
                switch verification {
                case .verified(let transaction):
                    await transaction.finish()
                    ownedProductIDs.insert(transaction.productID)
                case .unverified(_, let error):
                    errorMessage = "The purchase couldn't be verified: \(error.localizedDescription)"
                }
            case .userCancelled, .pending:
                break
            @unknown default:
                break
            }
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    /// Required by the App Store: restores purchases made with the same Apple Account.
    func restore() async {
        do {
            try await AppStore.sync()
        } catch {
            errorMessage = error.localizedDescription
        }
        await refreshEntitlements()
    }
}
