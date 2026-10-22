import AuthenticationServices
import GoogleSignInSwift
import SwiftUI

/// Sign in with Apple, Google or email. Signing in is optional.
struct SignInSection: View {
    private enum EmailMode: String, CaseIterable, Identifiable {
        case signIn = "Sign in"
        case create = "Create account"
        var id: String { rawValue }
    }

    @Environment(AuthService.self) private var auth
    @Environment(\.colorScheme) private var colorScheme

    @State private var emailMode = EmailMode.signIn
    @State private var name = ""
    @State private var email = ""
    @State private var password = ""

    var body: some View {
        if !auth.isConfigured {
            Section {
                Label {
                    Text("Sign-in isn't set up yet. Add your Firebase `GoogleService-Info.plist` to the project — see the README. Everything else works without an account.")
                        .font(.footnote)
                } icon: {
                    Image(systemName: "exclamationmark.triangle.fill").foregroundStyle(.orange)
                }
            }
        }

        Section {
            SignInWithAppleButton(.signIn) { request in
                auth.prepare(request)
            } onCompletion: { result in
                Task { await auth.handleAppleSignIn(result) }
            }
            .signInWithAppleButtonStyle(colorScheme == .dark ? .white : .black)
            .frame(height: 48)
            .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 8, trailing: 16))

            GoogleSignInButton {
                Task { await auth.signInWithGoogle() }
            }
            .frame(height: 48)
            .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 8, trailing: 16))
        } header: {
            Text("Sign in")
        } footer: {
            Text("Sign in to keep your account across devices. You can use the app without one.")
        }
        .disabled(auth.isBusy)

        Section {
            Picker("Mode", selection: $emailMode) {
                ForEach(EmailMode.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)
            .listRowBackground(Color.clear)
            .listRowInsets(EdgeInsets())

            if emailMode == .create {
                TextField("Name (optional)", text: $name)
                    .textContentType(.name)
            }
            TextField("Email", text: $email)
                .textContentType(.emailAddress)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
            SecureField("Password", text: $password)
                .textContentType(emailMode == .create ? .newPassword : .password)

            Button {
                Task { await submit() }
            } label: {
                HStack {
                    Spacer()
                    if auth.isBusy {
                        ProgressView()
                    } else {
                        Text(emailMode.rawValue).bold()
                    }
                    Spacer()
                }
            }
            .disabled(!canSubmit)

            if emailMode == .signIn {
                Button("Forgot password?") {
                    Task { await auth.sendPasswordReset(email: email) }
                }
                .font(.footnote)
                .disabled(!isValidEmail)
            }
        } header: {
            Text("Email")
        } footer: {
            if let info = auth.infoMessage {
                Text(info)
            } else if emailMode == .create {
                Text("Use at least 6 characters for your password.")
            }
        }
    }

    private var isValidEmail: Bool {
        let trimmed = email.trimmingCharacters(in: .whitespaces)
        return trimmed.contains("@") && trimmed.contains(".")
    }

    private var canSubmit: Bool {
        isValidEmail && password.count >= 6 && !auth.isBusy
    }

    private func submit() async {
        let trimmedEmail = email.trimmingCharacters(in: .whitespaces)
        switch emailMode {
        case .signIn:
            await auth.signIn(email: trimmedEmail, password: password)
        case .create:
            await auth.createAccount(email: trimmedEmail, password: password, displayName: name)
        }
        if auth.isSignedIn { password = "" }
    }
}
