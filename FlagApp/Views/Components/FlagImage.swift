import SwiftUI

/// Shows a flag at its natural aspect ratio, loading remote flags on demand.
struct FlagImage: View {
    let source: FlagSource
    var cornerRadius: CGFloat = 4

    @State private var loaded: (key: String, image: UIImage)?
    @State private var failedKey: String?

    init(_ source: FlagSource, cornerRadius: CGFloat = 4) {
        self.source = source
        self.cornerRadius = cornerRadius
    }

    private var image: UIImage? {
        if let loaded, loaded.key == source.cacheKey { return loaded.image }
        return FlagImageLoader.bundledImage(for: source)
    }

    var body: some View {
        Group {
            if let image {
                Image(uiImage: image)
                    .resizable()
                    .interpolation(.high)
                    .scaledToFit()
                    .clipShape(RoundedRectangle(cornerRadius: cornerRadius))
                    .overlay {
                        RoundedRectangle(cornerRadius: cornerRadius)
                            .strokeBorder(Color.primary.opacity(0.15), lineWidth: 0.5)
                    }
            } else {
                RoundedRectangle(cornerRadius: cornerRadius)
                    .fill(Color(.secondarySystemFill))
                    .aspectRatio(3 / 2, contentMode: .fit)
                    .overlay {
                        if failedKey == source.cacheKey {
                            Image(systemName: "flag.slash")
                                .foregroundStyle(.secondary)
                        } else {
                            ProgressView()
                        }
                    }
            }
        }
        .task(id: source.cacheKey) {
            guard image == nil else { return }
            do {
                let image = try await FlagImageLoader.shared.image(for: source)
                loaded = (source.cacheKey, image)
            } catch {
                failedKey = source.cacheKey
            }
        }
        .accessibilityHidden(true)
    }
}
