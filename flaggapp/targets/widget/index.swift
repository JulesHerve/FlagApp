import SwiftUI
import WidgetKit

@main
struct FlagHunterWidgets: WidgetBundle {
  var body: some Widget {
    FlagOfTheDayWidget()
    FavouriteFlagsWidget()
    DailyStreakWidget()
    FlagFactsWidget()
  }
}
