import SwiftUI

struct QuizSetupView: View {
    let pack: Pack
    let favoriteCount: Int
    let onStart: (QuizConfig) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var config: QuizConfig

    init(pack: Pack, mode: GameMode, favoriteCount: Int, favoritesOnly: Bool, onStart: @escaping (QuizConfig) -> Void) {
        self.pack = pack
        self.favoriteCount = favoriteCount
        self.onStart = onStart
        var config = QuizConfig()
        config.mode = mode
        config.favoritesOnly = favoritesOnly && favoriteCount > 0
        _config = State(initialValue: config)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Game mode") {
                    Picker("Game mode", selection: $config.mode) {
                        ForEach(GameMode.allCases) { mode in
                            Label {
                                VStack(alignment: .leading) {
                                    Text(mode.title)
                                    Text(mode.subtitle)
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                            } icon: {
                                Image(systemName: mode.symbol)
                            }
                            .tag(mode)
                        }
                    }
                    .pickerStyle(.inline)
                    .labelsHidden()
                }

                Section {
                    Toggle("60-second sprint", isOn: $config.isSprint.animation())
                    if !config.isSprint {
                        Picker("Questions", selection: $config.questionCount) {
                            Text("10").tag(Int?.some(10))
                            Text("20").tag(Int?.some(20))
                            Text("All \(pack.regions.count)").tag(Int?.none)
                        }
                        .pickerStyle(.segmented)
                        Toggle("Repeat mistakes at the end", isOn: $config.retryMistakes)
                    }
                } header: {
                    Text("Length")
                } footer: {
                    Text("Flags that are due for review come first, then new ones, easiest first.")
                }

                Section {
                    Toggle("Favourites only (\(favoriteCount))", isOn: $config.favoritesOnly)
                        .disabled(favoriteCount == 0)
                } footer: {
                    if favoriteCount == 0 {
                        Text("Star flags in this pack to practise just those.")
                    }
                }
            }
            .navigationTitle(pack.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Start") { onStart(config) }
                        .bold()
                }
            }
        }
        .presentationDetents([.large])
    }
}
