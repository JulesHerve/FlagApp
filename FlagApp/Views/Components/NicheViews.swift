import SwiftUI

/// Five pips, filled up to a nicheness level.
struct NicheMeter: View {
    let level: NicheLevel
    var pipSize: CGFloat = 6

    var body: some View {
        HStack(spacing: pipSize / 2) {
            ForEach(NicheLevel.allCases) { step in
                Capsule()
                    .fill(step <= level ? level.color : Color(.tertiarySystemFill))
                    .frame(width: pipSize * 1.6, height: pipSize)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Nicheness: \(level.title), level \(level.rawValue) of \(NicheLevel.allCases.count)")
    }
}

/// A capsule with a level's symbol and name.
struct NicheBadge: View {
    let level: NicheLevel
    var compact = false

    var body: some View {
        Label(level.title, systemImage: level.symbol)
            .labelStyle(.titleAndIcon)
            .font(compact ? .caption2.weight(.semibold) : .caption.weight(.semibold))
            .foregroundStyle(level.color)
            .padding(.horizontal, compact ? 6 : 8)
            .padding(.vertical, compact ? 2 : 3)
            .background(level.color.opacity(0.14), in: Capsule())
            .accessibilityLabel("Nicheness: \(level.title)")
    }
}

/// A flag's nicheness: its level, score and where it ranks among every flag in the app.
struct NicheSummary: View {
    let score: Double
    let rank: Int?
    let total: Int?

    var body: some View {
        let level = NicheLevel(score: score)
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                NicheBadge(level: level)
                Spacer()
                Text("\(Int(score.rounded())) / 100")
                    .font(.subheadline.monospacedDigit().weight(.semibold))
                    .foregroundStyle(level.color)
            }
            ProgressView(value: score, total: 100)
                .tint(level.color)
            if let rank, let total, total > 0 {
                Text(rankDescription(rank: rank, total: total))
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
        }
        .accessibilityElement(children: .combine)
    }

    private func rankDescription(rank: Int, total: Int) -> String {
        let percentile = Int((Double(rank) / Double(total) * 100).rounded())
        let position = "#\(rank.formatted()) of \(total.formatted()) flags"
        switch percentile {
        case 95...: return "\(position). More niche than \(min(percentile, 99))% of the flags in the app."
        case ..<10: return "\(position). One of the best-known flags."
        default: return "\(position), from best-known to most niche."
        }
    }
}
