import SwiftUI
import WidgetKit

/// Home screens set to Tinted or Clear (and the lock screen and StandBy) draw widgets
/// without their background, in a single tint. Filled shapes with text or icons on them then
/// turn into blank blocks, and pictures turn into silhouettes. These helpers let the widgets
/// switch to outlines there and keep the flags in their real colours.
extension WidgetRenderingMode {
  /// True when iOS draws the widget in one tint (Tinted, Clear, lock screen, StandBy).
  var isTinted: Bool { self != .fullColor }
}

extension Image {
  /// Keeps a flag in full colour on Tinted and Clear home screens (iOS 18 and later).
  @ViewBuilder
  func keepingFullColour() -> some View {
    if #available(iOS 18.0, *) {
      self.widgetAccentedRenderingMode(.fullColor)
    } else {
      self
    }
  }
}
