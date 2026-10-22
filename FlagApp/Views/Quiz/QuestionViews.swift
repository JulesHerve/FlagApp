import SwiftUI

/// How a multiple-choice option should look after the player answers.
enum OptionState {
    case idle, correct, wrong, dimmed

    init(option: Region, question: QuizSession.Question, outcome: QuizSession.Outcome?) {
        guard let outcome else {
            self = .idle
            return
        }
        if option.id == question.answer.id {
            self = .correct
        } else if case .wrong(let given?) = outcome, given.id == option.id {
            self = .wrong
        } else {
            self = .dimmed
        }
    }

    var tint: Color {
        switch self {
        case .idle: Color(.secondarySystemBackground)
        case .correct: MapPalette.correct.opacity(0.25)
        case .wrong: MapPalette.wrong.opacity(0.25)
        case .dimmed: Color(.secondarySystemBackground).opacity(0.5)
        }
    }

    var border: Color {
        switch self {
        case .idle, .dimmed: .clear
        case .correct: MapPalette.correct
        case .wrong: MapPalette.wrong
        }
    }
}

private struct OptionButtonStyle: ButtonStyle {
    let state: OptionState

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .frame(maxWidth: .infinity)
            .padding(.vertical, 14)
            .padding(.horizontal, 12)
            .background(state.tint, in: RoundedRectangle(cornerRadius: 12))
            .overlay {
                RoundedRectangle(cornerRadius: 12).strokeBorder(state.border, lineWidth: 2)
            }
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .opacity(state == .dimmed ? 0.6 : 1)
            .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
    }
}

/// See a flag, pick its name.
struct FlagToNameQuestion: View {
    let session: QuizSession
    let question: QuizSession.Question

    var body: some View {
        VStack(spacing: 24) {
            Spacer(minLength: 0)
            FlagImage(question.answer.flag, cornerRadius: 6)
                .frame(maxWidth: 340, maxHeight: 220)
                .shadow(color: .black.opacity(0.15), radius: 8, y: 4)
            Text("Which flag is this?")
                .font(.headline)
                .foregroundStyle(.secondary)
            VStack(spacing: 10) {
                ForEach(question.options) { option in
                    Button {
                        session.answer(choice: option)
                    } label: {
                        Text(option.name)
                            .font(.body.weight(.medium))
                            .foregroundStyle(.primary)
                            .multilineTextAlignment(.center)
                    }
                    .buttonStyle(OptionButtonStyle(state: OptionState(option: option, question: question, outcome: session.outcome)))
                    .disabled(session.outcome != nil)
                }
            }
            Spacer(minLength: 0)
        }
        .padding()
    }
}

/// See a name, pick its flag.
struct NameToFlagQuestion: View {
    let session: QuizSession
    let question: QuizSession.Question

    private let columns = [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)]

    var body: some View {
        VStack(spacing: 20) {
            Spacer(minLength: 0)
            VStack(spacing: 4) {
                Text("Which flag belongs to")
                    .font(.headline)
                    .foregroundStyle(.secondary)
                Text(question.answer.name)
                    .font(.largeTitle.bold())
                    .multilineTextAlignment(.center)
                    .minimumScaleFactor(0.5)
                if let localName = question.answer.localName {
                    Text(localName)
                        .font(.title3)
                        .foregroundStyle(.secondary)
                }
            }
            LazyVGrid(columns: columns, spacing: 12) {
                ForEach(question.options) { option in
                    let state = OptionState(option: option, question: question, outcome: session.outcome)
                    Button {
                        session.answer(choice: option)
                    } label: {
                        VStack(spacing: 6) {
                            FlagImage(option.flag)
                                .frame(height: 90)
                            if session.outcome != nil {
                                Text(option.name)
                                    .font(.caption)
                                    .foregroundStyle(.primary)
                                    .lineLimit(1)
                                    .minimumScaleFactor(0.7)
                            }
                        }
                    }
                    .buttonStyle(OptionButtonStyle(state: state))
                    .disabled(session.outcome != nil)
                    .accessibilityLabel("Option \((question.options.firstIndex(of: option) ?? 0) + 1)")
                }
            }
            Spacer(minLength: 0)
        }
        .padding()
    }
}

/// See a flag, type its name.
struct TypeNameQuestion: View {
    let session: QuizSession
    let question: QuizSession.Question

    @State private var text = ""
    @State private var hint: String?
    @FocusState private var isFocused: Bool

    var body: some View {
        VStack(spacing: 20) {
            Spacer(minLength: 0)
            FlagImage(question.answer.flag, cornerRadius: 6)
                .frame(maxWidth: 340, maxHeight: 200)
                .shadow(color: .black.opacity(0.15), radius: 8, y: 4)
            Text("Name this flag")
                .font(.headline)
                .foregroundStyle(.secondary)

            TextField("Type the name…", text: $text)
                .font(.title3)
                .padding(12)
                .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12))
                .autocorrectionDisabled()
                .textInputAutocapitalization(.words)
                .submitLabel(.done)
                .focused($isFocused)
                .onSubmit(submit)
                .disabled(session.outcome != nil)

            if let hint {
                Text(hint)
                    .font(.callout.monospaced())
                    .foregroundStyle(.secondary)
                    .transition(.opacity)
            }

            if session.outcome == nil {
                HStack {
                    Button("Hint", systemImage: "lightbulb") {
                        withAnimation { hint = session.hint() }
                    }
                    Spacer()
                    Button("Give up") { session.giveUp() }
                    Button("Check", action: submit)
                        .buttonStyle(.borderedProminent)
                        .disabled(text.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
            Spacer(minLength: 0)
        }
        .padding()
        .onAppear { isFocused = true }
    }

    private func submit() {
        guard !text.trimmingCharacters(in: .whitespaces).isEmpty else { return }
        session.answer(typed: text)
    }
}

/// See a flag, tap its region on the map.
struct FindOnMapQuestion: View {
    let session: QuizSession
    let question: QuizSession.Question
    let geometry: PackGeometry

    var body: some View {
        VStack(spacing: 0) {
            HStack(spacing: 12) {
                FlagImage(question.answer.flag)
                    .frame(width: 84, height: 56)
                    .shadow(color: .black.opacity(0.15), radius: 4, y: 2)
                Text("Where does this flag belong?")
                    .font(.headline)
                Spacer(minLength: 0)
            }
            .padding(.horizontal)
            .padding(.bottom, 8)

            RegionMapView(
                pack: session.pack,
                geometry: geometry,
                fill: fill,
                focus: wrongAnswerFocus,
                onTap: { region in
                    if session.outcome == nil { session.answer(tapped: region) }
                }
            )
        }
    }

    /// After a wrong tap, fly to the right answer.
    private var wrongAnswerFocus: Region? {
        guard let outcome = session.outcome, !outcome.isCorrect else { return nil }
        return question.answer
    }

    private func fill(_ region: Region) -> Color {
        guard let outcome = session.outcome else { return MapPalette.region }
        if region.id == question.answer.id { return MapPalette.correct }
        if case .wrong(let given?) = outcome, given.id == region.id { return MapPalette.wrong }
        return MapPalette.region
    }
}
