import Foundation

/// Which favourite shows when: a new one every ten minutes, in a mixed order that goes through
/// all of them before any comes back. No SwiftUI here: the widget is in FavouriteFlags.swift.
enum FavouriteOrder {
  static let turn: TimeInterval = 10 * 60

  /// The ten-minute turn a time falls in, counted from 1970, so it changes on the clock's tens.
  static func turnNumber(_ date: Date) -> Int { Int((date.timeIntervalSince1970 / turn).rounded(.down)) }

  /// Now, then the start of each of the next turns.
  static func times(from now: Date, count: Int) -> [Date] {
    let next = turnNumber(now) + 1
    return [now] + (0..<max(0, count - 1)).map { Date(timeIntervalSince1970: Double(next + $0) * turn) }
  }

  /// The place in a list of `count` for a turn.
  static func place(turn: Int, count: Int) -> Int? {
    guard count > 0, turn >= 0 else { return nil }
    let round = turn / count
    return order(round: round, count: count)[turn % count]
  }

  /// One round through the list: shuffled, and never starting with the flag the last one ended on.
  private static func order(round: Int, count: Int) -> [Int] {
    var places = shuffled(round: round, count: count)
    if count > 1, round > 0, shuffled(round: round - 1, count: count).last == places[0] {
      // Swapped with the second, so the end stays as it was for the round after (bar lists of two).
      places.swapAt(0, 1)
    }
    return places
  }

  private static func shuffled(round: Int, count: Int) -> [Int] {
    // Two flags just take turns.
    if count <= 2 { return Array(0..<count) }
    var random = Mixer(state: UInt64(bitPattern: Int64(round)) &* 0x9E37_79B9_7F4A_7C15 &+ UInt64(count))
    return Array(0..<count).shuffled(using: &random)
  }
}

/// SplitMix64: the same numbers for the same start, so a reload never changes what's showing.
private struct Mixer: RandomNumberGenerator {
  var state: UInt64

  mutating func next() -> UInt64 {
    state &+= 0x9E37_79B9_7F4A_7C15
    var z = state
    z = (z ^ (z >> 30)) &* 0xBF58_476D_1CE4_E5B9
    z = (z ^ (z >> 27)) &* 0x94D0_49BB_1331_11EB
    return z ^ (z >> 31)
  }
}
