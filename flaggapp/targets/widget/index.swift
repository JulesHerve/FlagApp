import SwiftUI
import WidgetKit

@main
struct FlagHunterWidgets: WidgetBundle {
  var body: some Widget {
    FlagOfTheDayWidget()
    DailyStreakWidget()
    FlagFactsWidget()
  }
}
