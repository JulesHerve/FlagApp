import SwiftData
import SwiftUI

/// Full-screen container for a quiz round and its results.
struct QuizView: View {
    let launch: QuizLaunch
    let geometry: PackGeometry

    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context
    @Environment(ActivityCenter.self) private var activity
    @State private var session: QuizSession?
    @State private var savedSessionID: ObjectIdentifier?

    var body: some View {
        NavigationStack {
            Group {
                if let session {
                    if session.isFinished {
                        QuizResultsView(session: session, onPlayAgain: session.config.isDaily ? nil : start,
                                        onDone: { dismiss() })
                    } else {
                        QuizPlayView(session: session, geometry: geometry)
                    }
                } else {
                    ProgressView()
                }
            }
            .navigationTitle(launch.config.isDaily ? "Daily Challenge" : launch.config.mode.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button {
                        close()
                    } label: {
                        Image(systemName: "xmark")
                    }
                    .accessibilityLabel("End quiz")
                }
            }
        }
        .onAppear {
            if session == nil { start() }
        }
        .onChange(of: session?.isFinished) { _, finished in
            if finished == true { saveResult() }
        }
    }

    private func start() {
        let pack = launch.pack
        let context = self.context
        session = QuizSession(
            pack: pack,
            regions: launch.regions,
            config: launch.config,
            states: ProgressStore.states(forPack: pack.id, in: context)
        ) { region, grade in
            ProgressStore.record(grade, for: RegionRef(packID: pack.id, regionID: region.id), in: context)
        }
    }

    private func close() {
        guard let session, !session.isFinished, session.answeredCount > 0 else {
            dismiss()
            return
        }
        session.finish()
    }

    private func saveResult() {
        guard let session, session.answeredCount > 0, savedSessionID != ObjectIdentifier(session) else { return }
        savedSessionID = ObjectIdentifier(session)
        activity.record(QuizResultRecord(
            packID: session.pack.id,
            mode: session.config.mode.rawValue,
            correct: session.correctCount,
            total: session.answeredCount,
            bestStreak: session.bestStreak,
            isDaily: session.config.isDaily,
            isSprint: session.config.isSprint
        ), in: context)
    }
}

/// The question area, feedback bar and header for an in-progress round.
private struct QuizPlayView: View {
    let session: QuizSession
    let geometry: PackGeometry

    var body: some View {
        VStack(spacing: 0) {
            QuizHeader(session: session)
            if let question = session.current {
                questionView(question)
                    // The map keeps its zoom between questions; other modes start fresh.
                    .id(session.config.mode == .findOnMap ? "map" : question.id.uuidString)
                    .frame(maxHeight: .infinity)
                FeedbackBar(session: session, question: question)
            }
        }
        .onChange(of: session.outcome) { _, outcome in
            guard outcome == .correct else { return }
            let index = session.index
            Task {
                try? await Task.sleep(for: .milliseconds(900))
                if session.index == index, session.outcome != nil {
                    withAnimation { session.advance() }
                }
            }
        }
        .task {
            guard session.config.isSprint else { return }
            while !Task.isCancelled, !session.isFinished {
                try? await Task.sleep(for: .milliseconds(250))
                session.tick()
            }
        }
        .sensoryFeedback(trigger: session.outcome) { _, outcome in
            guard let outcome else { return nil }
            return outcome.isCorrect ? .success : .error
        }
    }

    @ViewBuilder
    private func questionView(_ question: QuizSession.Question) -> some View {
        switch session.config.mode {
        case .flagToName:
            FlagToNameQuestion(session: session, question: question)
        case .nameToFlag:
            NameToFlagQuestion(session: session, question: question)
        case .typeName:
            TypeNameQuestion(session: session, question: question)
        case .findOnMap:
            FindOnMapQuestion(session: session, question: question, geometry: geometry)
        }
    }
}

private struct QuizHeader: View {
    let session: QuizSession

    var body: some View {
        VStack(spacing: 8) {
            HStack {
                Label("\(session.correctCount)", systemImage: "checkmark.circle.fill")
                    .foregroundStyle(MapPalette.correct)
                    .accessibilityLabel("\(session.correctCount) correct")
                Spacer()
                if session.config.isSprint {
                    TimelineView(.periodic(from: .now, by: 0.5)) { context in
                        let remaining = Int((session.timeRemaining(at: context.date) ?? 0).rounded(.up))
                        Label("\(remaining)s", systemImage: "timer")
                            .foregroundStyle(remaining <= 10 ? MapPalette.wrong : .primary)
                            .monospacedDigit()
                    }
                } else {
                    Text("\(min(session.index + 1, session.questions.count)) / \(session.questions.count)")
                        .monospacedDigit()
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Label("\(session.streak)", systemImage: "flame.fill")
                    .foregroundStyle(session.streak >= 3 ? Color.orange : Color.secondary)
                    .accessibilityLabel("Streak \(session.streak)")
            }
            .font(.headline)
            if !session.config.isSprint {
                ProgressView(value: session.progress)
                    .tint(Mastery.familiar.color)
            }
        }
        .padding(.horizontal)
        .padding(.vertical, 8)
    }
}

private struct FeedbackBar: View {
    let session: QuizSession
    let question: QuizSession.Question

    var body: some View {
        if let outcome = session.outcome {
            HStack(alignment: .center, spacing: 12) {
                Image(systemName: icon(outcome))
                    .font(.title)
                    .foregroundStyle(color(outcome))
                VStack(alignment: .leading, spacing: 2) {
                    Text(title(outcome))
                        .font(.headline)
                    Text(detail(outcome))
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 0)
                FavoriteButton(ref: RegionRef(packID: session.pack.id, regionID: question.answer.id))
                Button("Next") {
                    withAnimation { session.advance() }
                }
                .buttonStyle(.borderedProminent)
                .keyboardShortcut(.defaultAction)
            }
            .padding()
            .frame(maxWidth: .infinity)
            .background(.regularMaterial)
            .transition(.move(edge: .bottom).combined(with: .opacity))
        }
    }

    private func icon(_ outcome: QuizSession.Outcome) -> String {
        switch outcome {
        case .correct: "checkmark.circle.fill"
        case .close: "checkmark.circle"
        case .wrong: "xmark.circle.fill"
        }
    }

    private func color(_ outcome: QuizSession.Outcome) -> Color {
        outcome.isCorrect ? MapPalette.correct : MapPalette.wrong
    }

    private func title(_ outcome: QuizSession.Outcome) -> String {
        switch outcome {
        case .correct: "Correct!"
        case .close: "Close enough!"
        case .wrong: "Not quite"
        }
    }

    private func detail(_ outcome: QuizSession.Outcome) -> String {
        let answer = question.answer
        let name = answer.localName.map { "\(answer.name) (\($0))" } ?? answer.name
        switch outcome {
        case .correct:
            return name
        case .close(let spelling):
            return "It's spelled \(spelling)."
        case .wrong(let given?):
            return "That's \(given.name). The answer was \(name)."
        case .wrong(nil):
            return "The answer was \(name)."
        }
    }
}
