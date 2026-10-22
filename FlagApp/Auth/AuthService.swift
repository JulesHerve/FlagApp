import AuthenticationServices
import FirebaseAuth
import FirebaseCore
import GoogleSignIn
import Observation
import UIKit

/// Sign in with Apple, Google, or email/password, backed by Firebase Authentication.
///
/// Signing in is optional: the whole app works as a guest. If `GoogleService-Info.plist`
/// hasn't been added to the project yet, `isConfigured` is false and the Account screen
/// explains how to set Firebase up.
@MainActor
@Observable
final class AuthService {
    struct Account: Equatable {
        let uid: String
        let displayName: String?
        let email: String?
        /// Firebase provider IDs, e.g. "apple.com", "google.com", "password".
        let providers: [String]

        var providerDescription: String {
            let names = providers.map { provider in
                switch provider {
                case "apple.com": "Apple"
                case "google.com": "Google"
                case "password": "Email"
                default: provider
                }
            }
            return names.joined(separator: ", ")
        }
    }

    private(set) var account: Account?
    private(set) var isBusy = false
    var errorMessage: String?
    var infoMessage: String?

    let isConfigured: Bool
    @ObservationIgnored private var listener: AuthStateDidChangeListenerHandle?
    @ObservationIgnored private var currentNonce: String?

    /// Call once at launch, before creating an `AuthService`.
    static func configureFirebaseIfAvailable() {
        guard FirebaseApp.app() == nil,
              Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil else { return }
        FirebaseApp.configure()
    }

    init() {
        isConfigured = FirebaseApp.app() != nil
        guard isConfigured else { return }
        account = Auth.auth().currentUser.map(Self.account(from:))
        listener = Auth.auth().addStateDidChangeListener { [weak self] _, user in
            Task { @MainActor in
                self?.account = user.map(Self.account(from:))
            }
        }
    }

    var isSignedIn: Bool { account != nil }

    // MARK: - Email

    func signIn(email: String, password: String) async {
        await perform {
            _ = try await Auth.auth().signIn(withEmail: email, password: password)
        }
    }

    func createAccount(email: String, password: String, displayName: String) async {
        await perform {
            let result = try await Auth.auth().createUser(withEmail: email, password: password)
            let trimmed = displayName.trimmingCharacters(in: .whitespacesAndNewlines)
            if !trimmed.isEmpty {
                let change = result.user.createProfileChangeRequest()
                change.displayName = trimmed
                try await change.commitChanges()
                self.account = Self.account(from: result.user)
            }
        }
    }

    func sendPasswordReset(email: String) async {
        await perform {
            try await Auth.auth().sendPasswordReset(withEmail: email)
            self.infoMessage = "Check your inbox for a link to reset your password."
        }
    }

    // MARK: - Apple

    /// Pass to `SignInWithAppleButton(onRequest:)`.
    func prepare(_ request: ASAuthorizationAppleIDRequest) {
        let nonce = AppleSignInNonce.random()
        currentNonce = nonce
        request.requestedScopes = [.fullName, .email]
        request.nonce = AppleSignInNonce.sha256(nonce)
    }

    /// Pass to `SignInWithAppleButton(onCompletion:)`.
    func handleAppleSignIn(_ result: Result<ASAuthorization, Error>) async {
        switch result {
        case .failure(let error):
            if (error as? ASAuthorizationError)?.code != .canceled {
                errorMessage = error.localizedDescription
            }
        case .success(let authorization):
            guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
                  let nonce = currentNonce,
                  let tokenData = credential.identityToken,
                  let idToken = String(data: tokenData, encoding: .utf8) else {
                errorMessage = "Apple didn't return a valid sign-in token. Please try again."
                return
            }
            let firebaseCredential = OAuthProvider.appleCredential(
                withIDToken: idToken,
                rawNonce: nonce,
                fullName: credential.fullName
            )
            await perform {
                _ = try await Auth.auth().signIn(with: firebaseCredential)
            }
        }
    }

    // MARK: - Google

    func signInWithGoogle() async {
        guard let clientID = FirebaseApp.app()?.options.clientID else {
            errorMessage = "Google sign-in isn't configured. Enable it in the Firebase console and re-download GoogleService-Info.plist."
            return
        }
        guard let presenter = UIApplication.shared.topViewController else { return }
        GIDSignIn.sharedInstance.configuration = GIDConfiguration(clientID: clientID)

        await perform {
            let result: GIDSignInResult
            do {
                result = try await GIDSignIn.sharedInstance.signIn(withPresenting: presenter)
            } catch let error as GIDSignInError where error.code == .canceled {
                return
            }
            guard let idToken = result.user.idToken?.tokenString else {
                throw AuthError.missingToken
            }
            let credential = GoogleAuthProvider.credential(
                withIDToken: idToken,
                accessToken: result.user.accessToken.tokenString
            )
            _ = try await Auth.auth().signIn(with: credential)
        }
    }

    // MARK: - Session

    func signOut() {
        guard isConfigured else { return }
        do {
            GIDSignIn.sharedInstance.signOut()
            try Auth.auth().signOut()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    /// Permanently deletes the account and the data synced with it (`deleteData` is
    /// given the user ID). Progress on this device is kept.
    ///
    /// For Sign in with Apple users this first re-runs Apple sign-in and revokes their
    /// token, as Apple requires (App Store Review Guideline 5.1.1(v)). That also counts
    /// as a recent sign-in, so Firebase allows the deletion.
    func deleteAccount(deleteData: (String) async throws -> Void) async {
        guard isConfigured, let user = Auth.auth().currentUser else { return }
        let uid = user.uid
        let usesApple = user.providerData.contains { $0.providerID == "apple.com" }
        await perform {
            if usesApple {
                let apple = try await AppleReauthenticator().reauthenticate()
                _ = try await user.reauthenticate(with: apple.credential)
                try await Auth.auth().revokeToken(withAuthorizationCode: apple.authorizationCode)
            }
            try await deleteData(uid)
            do {
                try await user.delete()
                GIDSignIn.sharedInstance.signOut()
            } catch let error as NSError where error.code == Self.requiresRecentLoginCode {
                throw AuthError.requiresRecentLogin
            }
        }
    }

    // MARK: - Helpers

    /// `AuthErrorCode.requiresRecentLogin`; compared by raw value because the Swift type of
    /// `AuthErrorCode` changed between Firebase 10 and 11.
    private static let requiresRecentLoginCode = 17014

    enum AuthError: LocalizedError {
        case missingToken
        case requiresRecentLogin

        var errorDescription: String? {
            switch self {
            case .missingToken: "The sign-in provider didn't return a token. Please try again."
            case .requiresRecentLogin: "For your security, please sign out and sign in again before deleting your account."
            }
        }
    }

    private func perform(_ work: () async throws -> Void) async {
        guard isConfigured else {
            errorMessage = "Sign-in isn't set up yet. Add GoogleService-Info.plist to the project (see README)."
            return
        }
        isBusy = true
        errorMessage = nil
        infoMessage = nil
        defer { isBusy = false }
        do {
            try await work()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    private static func account(from user: User) -> Account {
        Account(
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            providers: user.providerData.map(\.providerID)
        )
    }
}

extension UIApplication {
    /// The view controller to present system sign-in sheets from.
    var topViewController: UIViewController? {
        let scene = connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .first { $0.activationState == .foregroundActive } ?? connectedScenes.first as? UIWindowScene
        var top = scene?.windows.first(where: \.isKeyWindow)?.rootViewController
        while let presented = top?.presentedViewController {
            top = presented
        }
        return top
    }
}
