import FirebaseCore
import FirebaseFirestore
import Foundation
import Observation
import SwiftData

/// Keeps progress, favourites, quiz history and achievements in Firestore under the
/// signed-in user, so they follow the player across devices.
///
/// Layout: `users/{uid}/reviews|favorites|results|achievements/{docID}`. Data is merged
/// on sign-in and whenever the app becomes active, and each change is pushed as it
/// happens (Firestore queues writes while offline). See `firestore.rules`.
@MainActor
@Observable
final class SyncService: ProgressObserver {
    enum Status: Equatable {
        case signedOut
        case syncing
        case synced(Date)
        case failed(String)
    }

    private(set) var status: Status = .signedOut

    @ObservationIgnored private let container: ModelContainer
    @ObservationIgnored private var uid: String?
    @ObservationIgnored private var isSyncing = false

    init(container: ModelContainer) {
        self.container = container
    }

    private var context: ModelContext { container.mainContext }

    private var db: Firestore? {
        FirebaseApp.app() == nil ? nil : Firestore.firestore()
    }

    private var userDocument: DocumentReference? {
        guard let uid, let db else { return nil }
        return db.collection("users").document(uid)
    }

    // MARK: - Lifecycle

    /// Call when the signed-in account changes (including at launch).
    func accountChanged(uid: String?) async {
        guard uid != self.uid || status == .signedOut else { return }
        self.uid = uid
        guard uid != nil, db != nil else {
            ProgressStore.observer = nil
            status = .signedOut
            return
        }
        ProgressStore.observer = self
        await syncNow()
    }

    /// Two-way merge of everything. Safe to call often.
    func syncNow() async {
        guard let uid, let user = userDocument, !isSyncing else { return }
        isSyncing = true
        status = .syncing
        defer { isSyncing = false }
        do {
            try await mergeReviews(user)
            try await mergeFavorites(user, uid: uid)
            try await mergeResults(user)
            try await mergeAchievements(user)
            try await user.setData(["updatedAt": Date.now.timeIntervalSince1970], merge: true)
            try context.save()
            status = .synced(.now)
        } catch {
            status = .failed(error.localizedDescription)
        }
    }

    /// Deletes everything stored for the user. Call before deleting the account.
    func deleteRemoteData(uid: String) async throws {
        guard let db else { return }
        let user = db.collection("users").document(uid)
        var writes: [Write] = []
        for name in ["reviews", "favorites", "results", "achievements"] {
            let documents = try await user.collection(name).getDocuments().documents
            writes += documents.map { Write.delete($0.reference) }
        }
        writes.append(.delete(user))
        try await commit(writes)
        UserDefaults.standard.removeObject(forKey: Self.favoritesBaseKey(uid))
    }

    // MARK: - Pushing local changes

    nonisolated func reviewRecorded(_ snapshot: ReviewSnapshot) {
        Task { @MainActor in
            self.userDocument?.collection("reviews").document(Self.docID(snapshot.ref.key))
                .setData(Self.data(snapshot), completion: nil)
        }
    }

    nonisolated func favoriteChanged(_ ref: RegionRef, isFavorite: Bool) {
        Task { @MainActor in
            guard let uid = self.uid, let user = self.userDocument else { return }
            let document = user.collection("favorites").document(Self.docID(ref.key))
            var base = Self.favoritesBase(uid)
            if isFavorite {
                document.setData(["packID": ref.packID, "regionID": ref.regionID,
                                  "createdAt": Date.now.timeIntervalSince1970], completion: nil)
                base.insert(ref.key)
            } else {
                document.delete(completion: nil)
                base.remove(ref.key)
            }
            Self.setFavoritesBase(base, uid: uid)
        }
    }

    nonisolated func progressReset(packID: String) {
        Task { @MainActor in
            guard let user = self.userDocument else { return }
            let documents = (try? await user.collection("reviews")
                .whereField("packID", isEqualTo: packID).getDocuments().documents) ?? []
            try? await self.commit(documents.map { Write.delete($0.reference) })
        }
    }

    func resultSaved(_ result: QuizResultRecord) {
        userDocument?.collection("results").document(result.syncID).setData(Self.data(result), completion: nil)
    }

    func achievementUnlocked(_ unlock: AchievementUnlock) {
        userDocument?.collection("achievements").document(unlock.achievementID)
            .setData(["unlockedAt": unlock.unlockedAt.timeIntervalSince1970], completion: nil)
    }

    // MARK: - Merging

    private func mergeReviews(_ user: DocumentReference) async throws {
        let collection = user.collection("reviews")
        var remote: [String: ReviewSnapshot] = [:]
        for document in try await collection.getDocuments().documents {
            if let snapshot = Self.reviewSnapshot(document.data()) {
                remote[document.documentID] = snapshot
            }
        }

        let locals = try context.fetch(FetchDescriptor<ReviewRecord>())
        var localByID: [String: ReviewRecord] = [:]
        for record in locals { localByID[Self.docID(record.key)] = record }

        var writes: [Write] = []
        for (id, record) in localByID {
            if Self.time(record.lastReviewed) > Self.time(remote[id]?.state.lastReviewed) {
                writes.append(.set(collection.document(id), Self.data(record.snapshot)))
            }
        }
        for (id, snapshot) in remote where Self.time(snapshot.state.lastReviewed) > Self.time(localByID[id]?.lastReviewed) {
            let record = localByID[id] ?? {
                let record = ReviewRecord(ref: snapshot.ref)
                context.insert(record)
                return record
            }()
            record.state = snapshot.state
            record.correctCount = snapshot.correctCount
            record.incorrectCount = snapshot.incorrectCount
        }
        try await commit(writes)
    }

    /// Three-way merge against the set seen at the last sync, so a favourite removed on
    /// one device is removed everywhere instead of coming back.
    private func mergeFavorites(_ user: DocumentReference, uid: String) async throws {
        let collection = user.collection("favorites")
        var remote: [String: RegionRef] = [:]
        for document in try await collection.getDocuments().documents {
            let data = document.data()
            if let packID = data["packID"] as? String, let regionID = data["regionID"] as? String {
                let ref = RegionRef(packID: packID, regionID: regionID)
                remote[ref.key] = ref
            }
        }
        let locals = try context.fetch(FetchDescriptor<FavoriteFlag>())
        var local: [String: FavoriteFlag] = [:]
        for favorite in locals { local[favorite.key] = favorite }
        let base = Self.favoritesBase(uid)

        var writes: [Write] = []
        var result = Set<String>()
        for key in Set(remote.keys).union(local.keys) {
            switch (local[key], remote[key]) {
            case (.some, .some):
                result.insert(key)
            case (.some(let favorite), .none):
                if base.contains(key) {
                    context.delete(favorite)                 // removed on another device
                } else {
                    writes.append(.set(collection.document(Self.docID(key)), [
                        "packID": favorite.packID, "regionID": favorite.regionID,
                        "createdAt": favorite.createdAt.timeIntervalSince1970,
                    ]))
                    result.insert(key)
                }
            case (.none, .some(let ref)):
                if base.contains(key) {
                    writes.append(.delete(collection.document(Self.docID(key))))  // removed here
                } else {
                    context.insert(FavoriteFlag(ref: ref))
                    result.insert(key)
                }
            case (.none, .none):
                break
            }
        }
        try await commit(writes)
        Self.setFavoritesBase(result, uid: uid)
    }

    private func mergeResults(_ user: DocumentReference) async throws {
        let collection = user.collection("results")
        let remoteDocuments = try await collection.getDocuments().documents
        let locals = try context.fetch(FetchDescriptor<QuizResultRecord>())
        let localIDs = Set(locals.map(\.syncID))
        let remoteIDs = Set(remoteDocuments.map(\.documentID))

        for document in remoteDocuments where !localIDs.contains(document.documentID) {
            if let result = Self.result(document.data(), syncID: document.documentID) {
                context.insert(result)
            }
        }
        let writes: [Write] = locals.filter { !remoteIDs.contains($0.syncID) }
            .map { Write.set(collection.document($0.syncID), Self.data($0)) }
        try await commit(writes)
    }

    private func mergeAchievements(_ user: DocumentReference) async throws {
        let collection = user.collection("achievements")
        var remote: [String: Date] = [:]
        for document in try await collection.getDocuments().documents {
            if let time = Self.number(document.data()["unlockedAt"]) {
                remote[document.documentID] = Date(timeIntervalSince1970: time)
            }
        }
        let locals = try context.fetch(FetchDescriptor<AchievementUnlock>())
        var writes: [Write] = []
        for unlock in locals where remote[unlock.achievementID] == nil {
            writes.append(.set(collection.document(unlock.achievementID),
                               ["unlockedAt": unlock.unlockedAt.timeIntervalSince1970]))
        }
        let localIDs = Set(locals.map(\.achievementID))
        for (id, date) in remote where !localIDs.contains(id) {
            context.insert(AchievementUnlock(achievementID: id, unlockedAt: date))
        }
        try await commit(writes)
    }

    // MARK: - Writing

    private enum Write {
        case set(DocumentReference, [String: Any])
        case delete(DocumentReference)
    }

    /// Commits in batches (Firestore allows 500 writes per batch).
    private func commit(_ writes: [Write]) async throws {
        guard let db, !writes.isEmpty else { return }
        for start in stride(from: 0, to: writes.count, by: 400) {
            let batch = db.batch()
            for write in writes[start..<min(start + 400, writes.count)] {
                switch write {
                case .set(let reference, let data): batch.setData(data, forDocument: reference)
                case .delete(let reference): batch.deleteDocument(reference)
                }
            }
            try await batch.commit()
        }
    }

    // MARK: - Encoding

    /// Firestore document IDs can't contain "/".
    static func docID(_ key: String) -> String {
        key.replacingOccurrences(of: "/", with: "|")
    }

    private static func time(_ date: Date?) -> Double {
        date?.timeIntervalSince1970 ?? -1
    }

    private static func number(_ value: Any?) -> Double? {
        (value as? NSNumber)?.doubleValue
    }

    static func data(_ snapshot: ReviewSnapshot) -> [String: Any] {
        var data: [String: Any] = [
            "packID": snapshot.packID,
            "regionID": snapshot.regionID,
            "ease": snapshot.state.ease,
            "intervalDays": snapshot.state.intervalDays,
            "repetitions": snapshot.state.repetitions,
            "lapses": snapshot.state.lapses,
            "due": snapshot.state.due.timeIntervalSince1970,
            "correct": snapshot.correctCount,
            "incorrect": snapshot.incorrectCount,
        ]
        if let lastReviewed = snapshot.state.lastReviewed {
            data["lastReviewed"] = lastReviewed.timeIntervalSince1970
        }
        return data
    }

    static func reviewSnapshot(_ data: [String: Any]) -> ReviewSnapshot? {
        guard let packID = data["packID"] as? String, let regionID = data["regionID"] as? String,
              let ease = number(data["ease"]), let interval = number(data["intervalDays"]),
              let due = number(data["due"]) else { return nil }
        let state = ReviewState(
            ease: ease,
            intervalDays: interval,
            repetitions: Int(number(data["repetitions"]) ?? 0),
            lapses: Int(number(data["lapses"]) ?? 0),
            due: Date(timeIntervalSince1970: due),
            lastReviewed: number(data["lastReviewed"]).map { Date(timeIntervalSince1970: $0) }
        )
        return ReviewSnapshot(packID: packID, regionID: regionID, state: state,
                              correctCount: Int(number(data["correct"]) ?? 0),
                              incorrectCount: Int(number(data["incorrect"]) ?? 0))
    }

    static func data(_ result: QuizResultRecord) -> [String: Any] {
        [
            "packID": result.packID,
            "mode": result.mode,
            "correct": result.correct,
            "total": result.total,
            "bestStreak": result.bestStreak,
            "date": result.date.timeIntervalSince1970,
            "isDaily": result.isDaily,
            "isSprint": result.isSprint,
        ]
    }

    static func result(_ data: [String: Any], syncID: String) -> QuizResultRecord? {
        guard let packID = data["packID"] as? String, let mode = data["mode"] as? String,
              let date = number(data["date"]) else { return nil }
        return QuizResultRecord(
            packID: packID,
            mode: mode,
            correct: Int(number(data["correct"]) ?? 0),
            total: Int(number(data["total"]) ?? 0),
            bestStreak: Int(number(data["bestStreak"]) ?? 0),
            date: Date(timeIntervalSince1970: date),
            isDaily: data["isDaily"] as? Bool ?? false,
            isSprint: data["isSprint"] as? Bool ?? false,
            syncID: syncID
        )
    }

    // MARK: - Favourites merge base

    private static func favoritesBaseKey(_ uid: String) -> String { "sync.favorites.base.\(uid)" }

    private static func favoritesBase(_ uid: String) -> Set<String> {
        Set(UserDefaults.standard.stringArray(forKey: favoritesBaseKey(uid)) ?? [])
    }

    private static func setFavoritesBase(_ keys: Set<String>, uid: String) {
        UserDefaults.standard.set(Array(keys), forKey: favoritesBaseKey(uid))
    }
}
