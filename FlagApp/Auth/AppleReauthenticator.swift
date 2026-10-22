import AuthenticationServices
import FirebaseAuth
import UIKit

/// Runs Sign in with Apple again to get a fresh credential and authorization code.
/// Apple requires apps to revoke the user's token with that code when they delete
/// their account (App Store Review Guideline 5.1.1(v)).
final class AppleReauthenticator: NSObject, ASAuthorizationControllerDelegate,
                                  ASAuthorizationControllerPresentationContextProviding {
    struct Result {
        let credential: AuthCredential
        let authorizationCode: String
    }

    private var continuation: CheckedContinuation<ASAuthorizationAppleIDCredential, Error>?
    private var anchor: ASPresentationAnchor?
    /// Kept alive until Apple calls back; the delegate reference is weak.
    private var controller: ASAuthorizationController?

    @MainActor
    func reauthenticate() async throws -> Result {
        let nonce = AppleSignInNonce.random()
        let request = ASAuthorizationAppleIDProvider().createRequest()
        request.requestedScopes = []
        request.nonce = AppleSignInNonce.sha256(nonce)
        anchor = UIApplication.shared.topViewController?.view.window

        let controller = ASAuthorizationController(authorizationRequests: [request])
        controller.delegate = self
        controller.presentationContextProvider = self
        self.controller = controller
        defer { self.controller = nil }
        let appleCredential = try await withCheckedThrowingContinuation {
            (continuation: CheckedContinuation<ASAuthorizationAppleIDCredential, Error>) in
            self.continuation = continuation
            controller.performRequests()
        }

        guard let tokenData = appleCredential.identityToken,
              let idToken = String(data: tokenData, encoding: .utf8),
              let codeData = appleCredential.authorizationCode,
              let code = String(data: codeData, encoding: .utf8) else {
            throw AuthService.AuthError.missingToken
        }
        let credential = OAuthProvider.appleCredential(withIDToken: idToken, rawNonce: nonce, fullName: nil)
        return Result(credential: credential, authorizationCode: code)
    }

    func authorizationController(controller: ASAuthorizationController,
                                 didCompleteWithAuthorization authorization: ASAuthorization) {
        if let credential = authorization.credential as? ASAuthorizationAppleIDCredential {
            continuation?.resume(returning: credential)
        } else {
            continuation?.resume(throwing: AuthService.AuthError.missingToken)
        }
        continuation = nil
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        continuation?.resume(throwing: error)
        continuation = nil
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        // Captured on the main actor before the request starts.
        anchor!
    }
}
