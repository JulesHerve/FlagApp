import SwiftUI
import WidgetKit

@main
struct FlagWidgetBundle: WidgetBundle {
    var body: some Widget {
        FlagOfTheDayWidget()
    }
}

struct FlagOfTheDayWidget: Widget {
    let kind = "FlagOfTheDay"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: FlagProvider()) { entry in
            FlagWidgetView(entry: entry)
                .containerBackground(for: .widget) {
                    Color(.systemBackground)
                }
        }
        .configurationDisplayName("Flag of the Day")
        .description("A new flag every day. Tap to learn about it.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryInline])
    }
}

struct FlagEntry: TimelineEntry {
    let date: Date
    let flag: DailyFlag?
    let image: UIImage?
}

struct FlagProvider: TimelineProvider {
    func placeholder(in context: Context) -> FlagEntry {
        entry(for: .now)
    }

    func getSnapshot(in context: Context, completion: @escaping (FlagEntry) -> Void) {
        completion(entry(for: .now))
    }

    /// Today's flag, then tomorrow's from midnight; WidgetKit asks again after that.
    func getTimeline(in context: Context, completion: @escaping (Timeline<FlagEntry>) -> Void) {
        let now = Date.now
        let calendar = Calendar.current
        let tomorrow = calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: now)) ?? now.addingTimeInterval(86_400)
        let dayAfter = calendar.date(byAdding: .day, value: 1, to: tomorrow) ?? tomorrow.addingTimeInterval(86_400)
        completion(Timeline(entries: [entry(for: now), entry(for: tomorrow)], policy: .after(dayAfter)))
    }

    private func entry(for date: Date) -> FlagEntry {
        let flag = FlagOfTheDay.flag(for: date, from: FlagOfTheDay.load())
        return FlagEntry(date: date, flag: flag, image: flag.flatMap { FlagOfTheDay.image(for: $0) })
    }
}

struct FlagWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: FlagEntry

    var body: some View {
        content
            .widgetURL(entry.flag.map(FlagOfTheDay.url(for:)))
    }

    @ViewBuilder
    private var content: some View {
        let name = entry.flag?.name ?? "Flag of the Day"
        switch family {
        case .accessoryInline:
            Label(name, systemImage: "flag.fill")
        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Label("Flag of the Day", systemImage: "flag.fill")
                    .font(.caption2)
                Text(name)
                    .font(.headline)
                    .widgetAccentable()
                    .lineLimit(2)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        case .systemMedium:
            HStack(spacing: 14) {
                flagImage
                    .frame(maxWidth: 150, maxHeight: 100)
                VStack(alignment: .leading, spacing: 4) {
                    Text("Flag of the Day")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.secondary)
                    Text(name)
                        .font(.title3.bold())
                        .lineLimit(2)
                        .minimumScaleFactor(0.7)
                    if let level = entry.flag?.nicheLevel {
                        Label(level.title, systemImage: level.symbol)
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(level.color)
                    } else if let pack = entry.flag?.packTitle {
                        Text(pack)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    if let note = entry.flag?.note {
                        Text(note)
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                            .lineLimit(2)
                    }
                }
                Spacer(minLength: 0)
            }
        default:
            VStack(spacing: 8) {
                flagImage
                    .frame(maxHeight: 80)
                Text(name)
                    .font(.caption.bold())
                    .multilineTextAlignment(.center)
                    .lineLimit(2)
                    .minimumScaleFactor(0.7)
            }
        }
    }

    @ViewBuilder
    private var flagImage: some View {
        if let image = entry.image {
            Image(uiImage: image)
                .resizable()
                .scaledToFit()
                .clipShape(RoundedRectangle(cornerRadius: 4))
                .overlay {
                    RoundedRectangle(cornerRadius: 4)
                        .strokeBorder(Color.primary.opacity(0.15), lineWidth: 0.5)
                }
        } else {
            Image(systemName: "flag.fill")
                .font(.largeTitle)
                .foregroundStyle(.secondary)
        }
    }
}

#Preview(as: .systemSmall) {
    FlagOfTheDayWidget()
} timeline: {
    FlagEntry(date: .now, flag: nil, image: nil)
}
