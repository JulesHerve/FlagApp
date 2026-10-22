import SwiftData
import SwiftUI

/// A star that adds or removes a flag from favourites.
struct FavoriteButton: View {
    let ref: RegionRef
    var font: Font = .title3

    @Environment(\.modelContext) private var context
    @Query private var matches: [FavoriteFlag]

    init(ref: RegionRef, font: Font = .title3) {
        self.ref = ref
        self.font = font
        let key = ref.key
        _matches = Query(filter: #Predicate<FavoriteFlag> { $0.key == key })
    }

    var body: some View {
        let isFavorite = !matches.isEmpty
        Button {
            ProgressStore.toggleFavorite(ref, in: context)
        } label: {
            Image(systemName: isFavorite ? "star.fill" : "star")
                .font(font)
                .foregroundStyle(isFavorite ? Color.yellow : Color.secondary)
                .contentTransition(.symbolEffect(.replace))
        }
        .buttonStyle(.borderless)
        .sensoryFeedback(.selection, trigger: isFavorite)
        .accessibilityLabel(isFavorite ? "Remove from favourites" : "Add to favourites")
    }
}
