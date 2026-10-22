import SwiftData
import SwiftUI

/// A flashcard session for a pack.
struct StudyLaunch: Identifiable {
    let id = UUID()
    let pack: Pack
    /// Regions to draw cards from (e.g. just favourites).
    let regions: [Region]
}

enum StudyDeck {
    static let size = 20

    /// Due cards first, then new ones (easiest first), then upcoming reviews.
    static func cards(from regions: [Region], states: [String: ReviewState], now: Date = .now) -> [Region] {
        QuestionPicker.pick(from: regions.filter(\.isQuizzable), states: states, count: size, now: now)
    }

    static func dueCount(regions: [Region], states: [String: ReviewState], now: Date = .now) -> Int {
        regions.filter { region in
            guard let state = states[region.id], state.lastReviewed != nil else { return false }
            return state.due <= now
        }.count
    }
}

/// Flashcards: see the flag, think of the name, flip, then say how well you knew it.
struct StudyView: View {
    let launch: StudyLaunch

    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context
    @Environment(ActivityCenter.self) private var activity
    @State private var cards: [Region]?
    @State private var index = 0
    @State private var isFlipped = false
    @State private var counts: [ReviewGrade: Int] = [:]
    @State private var isSaved = false

    var body: some View {
        NavigationStack {
            Group {
                if let cards {
                    if cards.isEmpty {
                        ContentUnavailableView("Nothing to study", systemImage: "rectangle.on.rectangle.slash",
                                               description: Text("This pack has no flags to study."))
                    } else if index < cards.count {
                        card(cards[index], number: index + 1, of: cards.count)
                    } else {
                        summary(total: cards.count)
                    }
                } else {
                    ProgressView()
                }
            }
            .navigationTitle(launch.pack.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button {
                        finish()
                    } label: {
                        Image(systemName: "xmark")
                    }
                    .accessibilityLabel("End study session")
                }
            }
        }
        .onAppear {
            guard cards == nil else { return }
            cards = StudyDeck.cards(from: launch.regions,
                                    states: ProgressStore.states(forPack: launch.pack.id, in: context))
        }
    }

    // MARK: - Card

    private func card(_ region: Region, number: Int, of total: Int) -> some View {
        VStack(spacing: 20) {
            ProgressView(value: Double(number - 1), total: Double(total))
                .tint(Mastery.familiar.color)
            Text("Card \(number) of \(total)")
                .font(.subheadline)
                .foregroundStyle(.secondary)

            ZStack {
                CardFace {
                    VStack(spacing: 16) {
                        FlagImage(region.flag, cornerRadius: 6)
                            .frame(maxWidth: 300, maxHeight: 200)
                        Text("Which flag is this?")
                            .font(.headline)
                            .foregroundStyle(.secondary)
                    }
                }
                .opacity(isFlipped ? 0 : 1)

                CardFace {
                    answer(region)
                }
                .opacity(isFlipped ? 1 : 0)
                .rotation3DEffect(.degrees(180), axis: (x: 0, y: 1, z: 0))
            }
            .rotation3DEffect(.degrees(isFlipped ? 180 : 0), axis: (x: 0, y: 1, z: 0))
            .onTapGesture {
                withAnimation(.spring(duration: 0.45)) { isFlipped.toggle() }
            }
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(.isButton)
            .accessibilityHint(isFlipped ? "" : "Shows the answer")

            if isFlipped {
                gradeButtons(region)
            } else {
                Button {
                    withAnimation(.spring(duration: 0.45)) { isFlipped = true }
                } label: {
                    Text("Show answer").frame(maxWidth: .infinity)
                }
                .buttonStyle(.borderedProminent)
                .controlSize(.large)
            }
        }
        .padding()
    }

    private func answer(_ region: Region) -> some View {
        VStack(spacing: 10) {
            FlagImage(region.flag)
                .frame(maxWidth: 140, maxHeight: 90)
            Text(region.name)
                .font(.title.bold())
                .multilineTextAlignment(.center)
                .minimumScaleFactor(0.6)
            if let localName = region.localName {
                Text(localName).font(.title3).foregroundStyle(.secondary)
            }
            if let level = region.nicheLevel {
                NicheBadge(level: level)
            }
            if let aliases = region.aliases, !aliases.isEmpty {
                Text("Also: " + aliases.prefix(3).joined(separator: ", "))
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
            if let note = region.note {
                Text(note)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
            FavoriteButton(ref: RegionRef(packID: launch.pack.id, regionID: region.id))
        }
    }

    private func gradeButtons(_ region: Region) -> some View {
        HStack(spacing: 8) {
            gradeButton("Again", grade: .again, color: MapPalette.wrong, region: region)
            gradeButton("Hard", grade: .hard, color: .orange, region: region)
            gradeButton("Good", grade: .good, color: MapPalette.correct, region: region)
            gradeButton("Easy", grade: .easy, color: Mastery.familiar.color, region: region)
        }
    }

    private func gradeButton(_ title: String, grade: ReviewGrade, color: Color, region: Region) -> some View {
        Button {
            ProgressStore.record(grade, for: RegionRef(packID: launch.pack.id, regionID: region.id), in: context)
            counts[grade, default: 0] += 1
            // Turn the next card face-down without animating, so its answer isn't shown.
            var transaction = Transaction()
            transaction.disablesAnimations = true
            withTransaction(transaction) {
                isFlipped = false
                index += 1
            }
            if let cards, index >= cards.count { save() }
        } label: {
            Text(title)
                .font(.subheadline.bold())
                .frame(maxWidth: .infinity)
                .padding(.vertical, 12)
        }
        .buttonStyle(.borderedProminent)
        .tint(color)
    }

    // MARK: - Summary

    private func summary(total: Int) -> some View {
        VStack(spacing: 20) {
            Image(systemName: "checkmark.circle.fill")
                .font(.system(size: 60))
                .foregroundStyle(MapPalette.correct)
            Text("Session complete")
                .font(.largeTitle.bold())
            HStack(spacing: 12) {
                StatTile(title: "Knew it", value: "\((counts[.good] ?? 0) + (counts[.easy] ?? 0))")
                StatTile(title: "Hard", value: "\(counts[.hard] ?? 0)")
                StatTile(title: "Again", value: "\(counts[.again] ?? 0)")
            }
            Text("Cards you missed will come back soon; the ones you knew are scheduled further out.")
                .font(.footnote)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
            Button {
                dismiss()
            } label: {
                Text("Done").frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.large)
        }
        .padding()
    }

    private func finish() {
        if index > 0 { save() }
        dismiss()
    }

    private func save() {
        guard !isSaved, index > 0 else { return }
        isSaved = true
        let knew = (counts[.good] ?? 0) + (counts[.easy] ?? 0) + (counts[.hard] ?? 0)
        activity.record(QuizResultRecord(packID: launch.pack.id, mode: QuizResultRecord.studyMode,
                                         correct: knew, total: index, bestStreak: 0), in: context)
    }
}

private struct CardFace<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        content
            .padding(24)
            .frame(maxWidth: .infinity, minHeight: 320)
            .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 20))
            .shadow(color: .black.opacity(0.08), radius: 10, y: 4)
    }
}
