import SwiftUI

struct QuizResultsView: View {
    let session: QuizSession
    /// `nil` hides the button (e.g. after the daily challenge).
    let onPlayAgain: (() -> Void)?
    let onDone: () -> Void

    @Environment(PackStore.self) private var packs

    private var accuracy: Int {
        guard session.answeredCount > 0 else { return 0 }
        return Int((Double(session.correctCount) / Double(session.answeredCount) * 100).rounded())
    }

    private var headline: String {
        if session.config.isSprint { return "Time's up!" }
        if session.config.isDaily && accuracy == 100 { return "Perfect daily!" }
        switch accuracy {
        case 100: return "Perfect round!"
        case 80...: return "Great work!"
        case 50...: return "Getting there"
        default: return "Keep practising"
        }
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 24) {
                Text(headline)
                    .font(.largeTitle.bold())
                    .padding(.top, 24)

                HStack(spacing: 12) {
                    StatTile(title: "Score", value: "\(session.correctCount)/\(session.answeredCount)")
                    StatTile(title: "Accuracy", value: "\(accuracy)%")
                    StatTile(title: "Best streak", value: "\(session.bestStreak)")
                }

                if let region = session.nichestCorrect, let niche = region.niche {
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Your nichest answer")
                            .font(.title3.bold())
                        HStack(spacing: 12) {
                            FlagImage(region.flag)
                                .frame(width: 60, height: 40)
                            Text(region.name).font(.headline)
                            Spacer()
                        }
                        NicheSummary(score: niche, rank: region.nicheRank, total: packs.catalog.rankedFlags)
                    }
                    .padding(12)
                    .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12))
                }

                if !session.mistakes.isEmpty {
                    VStack(alignment: .leading, spacing: 12) {
                        Text("Review these")
                            .font(.title3.bold())
                        ForEach(session.mistakes) { region in
                            HStack(spacing: 12) {
                                FlagImage(region.flag)
                                    .frame(width: 60, height: 40)
                                VStack(alignment: .leading) {
                                    Text(region.name).font(.headline)
                                    if let localName = region.localName {
                                        Text(localName).font(.subheadline).foregroundStyle(.secondary)
                                    }
                                }
                                Spacer()
                                FavoriteButton(ref: RegionRef(packID: session.pack.id, regionID: region.id))
                            }
                            .padding(10)
                            .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12))
                        }
                    }
                }

                VStack(spacing: 12) {
                    if let onPlayAgain {
                        Button(action: onPlayAgain) {
                            Label("Play again", systemImage: "arrow.counterclockwise")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.borderedProminent)
                        .controlSize(.large)
                    }

                    Button(action: onDone) {
                        Text("Done").frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.bordered)
                    .controlSize(.large)
                }
            }
            .padding()
        }
    }
}

struct StatTile: View {
    let title: String
    let value: String

    var body: some View {
        VStack(spacing: 4) {
            Text(value)
                .font(.title2.bold().monospacedDigit())
                .minimumScaleFactor(0.6)
                .lineLimit(1)
            Text(title)
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 14)
        .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12))
        .accessibilityElement(children: .combine)
    }
}
