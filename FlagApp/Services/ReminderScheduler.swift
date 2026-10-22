import Foundation
import UserNotifications

/// The daily practice reminder. Instead of one repeating notification, the next week's
/// reminders are scheduled one by one, so today's can be skipped once you've practised.
enum ReminderScheduler {
    enum Keys {
        static let enabled = "reminder.enabled"
        static let hour = "reminder.hour"
        static let minute = "reminder.minute"
    }

    static let defaultHour = 19
    static let identifiers = (0..<7).map { "daily-reminder-\($0)" }

    static var isEnabled: Bool { UserDefaults.standard.bool(forKey: Keys.enabled) }

    static var time: (hour: Int, minute: Int) {
        let defaults = UserDefaults.standard
        let hour = defaults.object(forKey: Keys.hour) as? Int ?? defaultHour
        return (hour, defaults.integer(forKey: Keys.minute))
    }

    static func requestAuthorization() async -> Bool {
        (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])) ?? false
    }

    static func reschedule(streak: Streaks.Summary, now: Date = .now, calendar: Calendar = .current) async {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: identifiers)
        guard isEnabled else { return }
        let (hour, minute) = time
        let today = calendar.startOfDay(for: now)

        for offset in 0..<identifiers.count {
            guard let day = calendar.date(byAdding: .day, value: offset, to: today),
                  let fireDate = calendar.date(bySettingHour: hour, minute: minute, second: 0, of: day),
                  fireDate > now,
                  !(offset == 0 && streak.practisedToday) else { continue }

            let content = UNMutableNotificationContent()
            // The streak is still alive on the next reminder: today's if you haven't
            // practised yet, otherwise tomorrow's.
            let isNextReminder = offset == (streak.practisedToday ? 1 : 0)
            if isNextReminder && streak.current > 0 {
                content.title = "Keep your \(streak.current)-day streak going 🔥"
                content.body = "Today's daily challenge is ready: 10 flags, about two minutes."
            } else {
                content.title = "Today's daily challenge is ready"
                content.body = "10 flags, about two minutes. Can you get them all?"
            }
            content.sound = .default

            let components = calendar.dateComponents([.year, .month, .day, .hour, .minute], from: fireDate)
            let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
            try? await center.add(UNNotificationRequest(identifier: identifiers[offset], content: content, trigger: trigger))
        }
    }
}
