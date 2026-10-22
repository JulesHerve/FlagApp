import SwiftUI

/// A flag with its name and a favourite star, for grids.
struct FlagTile: View {
    let packID: String
    let region: Region
    var mastery: Mastery?
    let onSelect: () -> Void

    var body: some View {
        VStack(spacing: 6) {
            Button(action: onSelect) {
                VStack(spacing: 6) {
                    FlagImage(region.flag)
                        .frame(height: 56)
                        .frame(maxWidth: .infinity)
                    Text(region.name)
                        .font(.caption.weight(.medium))
                        .foregroundStyle(.primary)
                        .lineLimit(2, reservesSpace: true)
                        .multilineTextAlignment(.center)
                }
            }
            .buttonStyle(.plain)
            .accessibilityLabel(region.name)

            HStack {
                if let mastery {
                    Circle()
                        .fill(mastery.color)
                        .frame(width: 8, height: 8)
                        .accessibilityLabel(mastery.title)
                }
                Spacer(minLength: 0)
                FavoriteButton(ref: RegionRef(packID: packID, regionID: region.id), font: .footnote)
            }
        }
        .padding(8)
        .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 10))
    }
}
