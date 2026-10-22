import Foundation
import Observation
import StoreKit

/// The one-off "All Packs" purchase. The world countries, territories and US states packs
/// (and the daily challenge) are free; everything marked `premium` in the catalog needs it.
@MainActor
@Observable
final class StoreService {
    static let allPacksProductID = "com.julesherve.flagapp.allpacks"

    private(set) var product: Product?
    private(set) var hasFullAccess = false
    private(set) var isPurchasing = false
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

    func isLocked(_ entry: Catalog.Entry) -> Bool {
        (entry.premium ?? false) && !hasFullAccess
    }

    func load() async {
        isLoading = true
        defer { isLoading = false }
        do {
            product = try await Product.products(for: [Self.allPacksProductID]).first
        } catch {
            errorMessage = error.localizedDescription
        }
        await refreshEntitlements()
    }

    func refreshEntitlements() async {
        var unlocked = false
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result,
               transaction.productID == Self.allPacksProductID,
               transaction.revocationDate == nil {
                unlocked = true
            }
        }
        hasFullAccess = unlocked
    }

    func purchase() async {
        guard let product, !isPurchasing else { return }
        isPurchasing = true
        defer { isPurchasing = false }
        do {
            switch try await product.purchase() {
            case .success(let verification):
                switch verification {
                case .verified(let transaction):
                    await transaction.finish()
                    hasFullAccess = true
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
