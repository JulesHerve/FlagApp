import Foundation

/// Where everything goes in the Flag Facts widget, worked out from its size. Plain numbers and
/// no SwiftUI (the views are in FlagFacts.swift), so it can be run on every flag off a phone.
struct FactLayout {
  enum Weight { case regular, semibold, bold }

  struct Words {
    let text: String
    let size: CGFloat
    let weight: Weight
    var frame: CGRect
  }

  /// The height of `text` wrapped to a width, or nil if a word would have to be broken.
  typealias Measure = (_ text: String, _ size: CGFloat, _ weight: Weight, _ width: CGFloat) -> CGFloat?

  /// The flag (on the back, the small one in the corner). Fills its frame, trimmed at the top and
  /// bottom where that is a little short for it.
  var flag: CGRect
  var name: Words
  /// What the flag is of. Empty for flags whose name says it.
  var of: Words?
  /// Only on the back.
  var fact: Words?

  private static let margin: CGFloat = 18

  static func make(_ flag: FlagFact, revealed: Bool, in size: CGSize, measure: Measure) -> FactLayout {
    let wide = size.width > size.height * 1.5
    if revealed { return back(flag, in: size, wide: wide, measure: measure) }
    return wide ? wideFront(flag, in: size, measure: measure) : smallFront(flag, in: size, measure: measure)
  }

  // MARK: Front

  /// The flag across the whole top, with the name under it. When that leaves too little room
  /// for the words, or the flag isn't a rectangle, a smaller flag inside the margins.
  private static func smallFront(_ flag: FlagFact, in size: CGSize, measure: Measure) -> FactLayout {
    let width = size.width - 2 * margin
    // A flag with plain field to spare loses a little of it, only if the words need the room.
    for trimmed in flag.shaped ? [] : flag.spare > 0 ? [0, flag.spare / 2, flag.spare] : [0] as [CGFloat] {
      let flagHeight = size.width / flag.ratio * (1 - trimmed)
      let below = size.height - flagHeight
      guard let (name, of, height) = title(flag, sizes: [28, 25, 22, 19, 17, 15], width: width, room: below - 14, measure: measure) else { continue }
      // Centred in what's left, a touch high like the flag's own optical centre.
      let top = flagHeight + (below - height) / 2 - 1
      return FactLayout(flag: CGRect(x: 0, y: 0, width: size.width, height: flagHeight), title: (name, of), at: CGPoint(x: margin, y: top))
    }
    let bottom: CGFloat = 14
    let gap: CGFloat = 9
    for (leastFlag, sizes) in [(0.3, [17, 15, 14, 13]), (0.15, [13, 12, 11, 10])] as [(CGFloat, [CGFloat])] {
      guard let (name, of, height) = title(flag, sizes: sizes, width: width, room: size.height * (1 - leastFlag) - margin - gap - bottom, measure: measure) else { continue }
      let box = CGSize(width: width, height: size.height - margin - gap - height - bottom)
      return FactLayout(flag: CGRect(origin: CGPoint(x: margin, y: margin), size: fitted(flag.ratio, in: box)),
                        title: (name, of), at: CGPoint(x: margin, y: size.height - bottom - height))
    }
    // Never needed by today's flags: the smallest words, over as many lines as they take.
    let name = Words(text: flag.name, size: 10, weight: .bold, frame: CGRect(x: 0, y: 0, width: width, height: size.height / 2))
    return FactLayout(flag: CGRect(origin: CGPoint(x: margin, y: margin), size: fitted(flag.ratio, in: CGSize(width: width, height: size.height * 0.3))),
                      title: (name, nil), at: CGPoint(x: margin, y: size.height / 2))
  }

  /// The flag on the left and its name on the right. Squarish flags fill the whole left end.
  private static func wideFront(_ flag: FlagFact, in size: CGSize, measure: Measure) -> FactLayout {
    let fillsEnd = !flag.shaped && size.height * flag.ratio <= size.width * 0.56
    let box = CGSize(width: size.width * 0.52, height: size.height - 2 * margin)
    let picture = fillsEnd ? CGSize(width: size.height * flag.ratio, height: size.height) : fitted(flag.ratio, in: box)
    let origin = fillsEnd ? CGPoint.zero : CGPoint(x: margin, y: (size.height - picture.height) / 2)
    let left = origin.x + picture.width + 16
    let width = size.width - left - 14
    let room = size.height - 2 * 14
    let (name, of, height) = title(flag, sizes: [28, 25, 22, 19, 17, 15, 14, 13, 12, 11, 10], width: width, room: room, measure: measure)
      ?? (Words(text: flag.name, size: 10, weight: .bold, frame: CGRect(x: 0, y: 0, width: width, height: room)), nil, room)
    return FactLayout(flag: CGRect(origin: origin, size: picture), title: (name, of), at: CGPoint(x: left, y: (size.height - height) / 2))
  }

  // MARK: Back

  /// The name with a small flag beside it, what it's of, and the fact as large as it fits at
  /// the bottom.
  private static func back(_ flag: FlagFact, in size: CGSize, wide: Bool, measure: Measure) -> FactLayout {
    let width = size.width - 2 * margin
    let bottom = size.height - 16
    let thumb = fitted(flag.ratio, in: wide ? CGSize(width: 54, height: 34) : CGSize(width: 33, height: 24))
    let corner = CGRect(x: size.width - margin - thumb.width, y: margin, width: thumb.width, height: thumb.height)

    // What to give up, in order, so the fact fits: its size, what the flag is of, the small flag.
    let tries: [(leastFact: CGFloat, showsOf: Bool, showsFlag: Bool)] = [
      (12, true, true), (11, true, true), (11, true, false), (11, false, true), (9, false, false),
    ]
    for (leastFact, showsOf, showsFlag) in tries {
      let picture = showsFlag ? corner : CGRect(x: corner.maxX, y: margin, width: 0, height: 0)
      let nameWidth = showsFlag ? width - thumb.width - 7 : width
      for name in names(flag, width: nameWidth, most: size.height * 0.4, measure: measure) {
        var header = max(name.frame.maxY, picture.maxY)
        var of: Words?
        if showsOf, !flag.of.isEmpty {
          guard let (ofSize, height) = ofLine(flag, most: 12, width: width, measure: measure) else { continue }
          // A line that would run under the small flag starts below it.
          let clear = measure(flag.of, ofSize, .regular, nameWidth) == height
          let top = clear ? name.frame.maxY + 1 : max(name.frame.maxY + 1, picture.maxY + 1)
          of = Words(text: flag.of, size: ofSize, weight: .regular, frame: CGRect(x: margin, y: top, width: width, height: height))
          header = max(header, top + height)
        }
        for factSize in [23, 21, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9] as [CGFloat] where factSize >= leastFact && (wide || factSize <= 21) {
          guard let height = measure(flag.fact, factSize, .semibold, width), height <= bottom - header - 5 else { continue }
          let fact = Words(text: flag.fact, size: factSize, weight: .semibold, frame: CGRect(x: margin, y: bottom - height, width: width, height: height))
          return FactLayout(flag: picture, name: name, of: of, fact: fact)
        }
      }
    }
    // Never needed by today's flags: just the fact.
    let fact = Words(text: flag.fact, size: 11, weight: .semibold, frame: CGRect(x: margin, y: margin, width: width, height: bottom - margin))
    return FactLayout(flag: .zero, name: Words(text: "", size: 11, weight: .bold, frame: .zero), of: nil, fact: fact)
  }

  /// The sizes the name can be on the back, best first: on one line, smaller over a few, then
  /// smallest on one (a long single word on a small phone).
  private static func names(_ flag: FlagFact, width: CGFloat, most: CGFloat, measure: Measure) -> [Words] {
    func words(_ size: CGFloat, _ height: CGFloat) -> Words {
      Words(text: flag.name, size: size, weight: .bold, frame: CGRect(x: margin, y: margin - 3, width: width, height: height))
    }
    func oneLine(_ sizes: [CGFloat]) -> [Words] {
      sizes.compactMap { size in measure(flag.name, size, .bold, width).flatMap { $0 < size * 1.6 ? words(size, $0) : nil } }
    }
    let several = ([15, 14, 13, 12, 11, 10] as [CGFloat]).compactMap { size in
      measure(flag.name, size, .bold, width).flatMap { $0 >= size * 1.6 && $0 <= most ? words(size, $0) : nil }
    }
    return oneLine([24, 21, 19, 17, 15, 14, 13]) + several + oneLine([12, 11, 10])
  }

  // MARK: Pieces

  /// The name and what it's of, one under the other, at the largest of `sizes` that fits.
  private static func title(_ flag: FlagFact, sizes: [CGFloat], width: CGFloat, room: CGFloat, measure: Measure) -> (Words, Words?, CGFloat)? {
    for size in sizes {
      guard let nameHeight = measure(flag.name, size, .bold, width) else { continue }
      let name = Words(text: flag.name, size: size, weight: .bold, frame: CGRect(x: 0, y: 0, width: width, height: nameHeight))
      if flag.of.isEmpty {
        if nameHeight <= room { return (name, nil, nameHeight) }
        continue
      }
      for most in size >= 25 ? [13, 12] : [min(size, 12), min(size, 11)] as [CGFloat] {
        guard let (ofSize, ofHeight) = ofLine(flag, most: most, width: width, measure: measure), nameHeight + 1 + ofHeight <= room else { continue }
        let of = Words(text: flag.of, size: ofSize, weight: .regular, frame: CGRect(x: 0, y: nameHeight + 1, width: width, height: ofHeight))
        return (name, of, nameHeight + 1 + ofHeight)
      }
    }
    return nil
  }

  /// What the flag is of: a touch smaller than `most` where that saves a line.
  private static func ofLine(_ flag: FlagFact, most: CGFloat, width: CGFloat, measure: Measure) -> (size: CGFloat, height: CGFloat)? {
    let small: CGFloat = 11
    let height = measure(flag.of, most, .regular, width)
    guard most > small, let smaller = measure(flag.of, small, .regular, width) else { return height.map { (most, $0) } }
    if let height, smaller > height - small { return (most, height) }
    return (small, smaller)
  }

  private static func fitted(_ ratio: CGFloat, in box: CGSize) -> CGSize {
    let width = min(box.width, box.height * ratio)
    return CGSize(width: width, height: width / ratio)
  }

  private init(flag: CGRect, name: Words, of: Words?, fact: Words?) {
    self.flag = flag
    self.name = name
    self.of = of
    self.fact = fact
  }

  private init(flag: CGRect, title: (Words, Words?), at origin: CGPoint) {
    self.flag = flag
    name = title.0
    name.frame.origin = origin
    of = title.1
    of?.frame.origin = CGPoint(x: origin.x, y: origin.y + title.0.frame.height + 1)
    fact = nil
  }
}
