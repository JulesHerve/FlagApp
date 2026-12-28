/** Checks typed answers, forgiving case, accents, punctuation, articles and small typos. */
export type Verdict =
  | { kind: 'exact' }
  /** Close enough to count, e.g. one letter off. Carries the canonical spelling. */
  | { kind: 'close'; spelling: string }
  | { kind: 'wrong' };

/** Lower-case, without accents, with a few letters that don't decompose spelled out. */
export function fold(text: string): string {
  return text
    .normalize('NFKD')
    // Combining marks (accents). Spelled out because not every JS engine supports \p{M}.
    .replace(/[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/œ/g, 'oe')
    .replace(/ł/g, 'l')
    .replace(/đ/g, 'd')
    .replace(/ı/g, 'i')
    .replace(/’/g, "'");
}

/** Letters (of any script) and digits; everything else separates words. */
function isWordCharacter(character: string): boolean {
  if (/[0-9]/.test(character)) return true;
  if (character.toLowerCase() !== character.toUpperCase()) return true;
  // Scripts without case (Arabic, Hebrew, Indic, CJK, …).
  return (character.codePointAt(0) ?? 0) >= 0x0590 && !/[\u2000-\u2bff\u3000-\u303f\ufe30-\ufe4f\uff00-\uff0f]/.test(character);
}

function words(text: string): string[] {
  const result: string[] = [];
  let word = '';
  for (const character of Array.from(text)) {
    if (isWordCharacter(character)) {
      word += character;
    } else if (word) {
      result.push(word);
      word = '';
    }
  }
  if (word) result.push(word);
  return result;
}

/** Collapses common abbreviations so "Saint Lucia" and "St. Lucia" compare equal. */
function canonical(word: string): string {
  switch (word) {
    case 'saint':
    case 'st':
    case 'ste':
    case 'sainte':
    case 'sankt':
      return 'st';
    case 'mount':
    case 'mt':
      return 'mt';
    default:
      return word;
  }
}

/** "And" in the app's languages, between two words: a lone "E" or "Y" is a name. */
const AND = new Set(['and', 'et', 'y', 'e', 'und']);

function canonicalWords(text: string): string[] {
  const all = words(fold(text).replace(/&/g, ' and '));
  return all.map((word, i) => (i > 0 && i < all.length - 1 && AND.has(word) ? 'and' : canonical(word)));
}

/** Allowed typos grow with the length of the answer. */
export function tolerance(target: string): number {
  const length = Array.from(target).length;
  if (length < 5) return 0;
  if (length < 10) return 1;
  return 2;
}

export function levenshtein(a: string, b: string): number {
  const x = Array.from(a);
  const y = Array.from(b);
  if (x.length === 0) return y.length;
  if (y.length === 0) return x.length;
  let previous = Array.from({ length: y.length + 1 }, (_, i) => i);
  let current = new Array<number>(y.length + 1).fill(0);
  for (let i = 1; i <= x.length; i++) {
    current[0] = i;
    for (let j = 1; j <= y.length; j++) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
    }
    [previous, current] = [current, previous];
  }
  return previous[y.length];
}

export class AnswerMatcher {
  private readonly ignoredWords: Set<string>;

  constructor(ignoredWords: readonly string[] = []) {
    this.ignoredWords = new Set(ignoredWords.map(fold));
  }

  normalize(text: string): string {
    const all = canonicalWords(text);
    const filtered = all.filter((word) => word !== 'the' && word !== 'of' && !this.ignoredWords.has(word));
    // Never strip a name down to nothing (e.g. a region literally called "To").
    return (filtered.length > 0 ? filtered : all).join(' ');
  }

  /** The whole name, folded, with nothing left out: for accepting an answer as it's typed. */
  full(text: string): string {
    return canonicalWords(text).join(' ');
  }

  /**
   * @param names The accepted names, canonical spelling first.
   * @param otherNames Names of other regions. A guess that exactly names a different region
   *   is wrong even if it is within typo distance (e.g. "Austria" for "Australia").
   */
  check(input: string, names: readonly string[], otherNames: readonly string[] = []): Verdict {
    const guess = this.normalize(input);
    if (!guess) return { kind: 'wrong' };
    const acceptedExactly = names.some((name) => this.normalize(name) === guess);
    if (!acceptedExactly && otherNames.some((name) => this.normalize(name) === guess)) {
      return { kind: 'wrong' };
    }
    let bestDistance = Infinity;
    for (const name of names) {
      const target = this.normalize(name);
      if (guess === target) return { kind: 'exact' };
      const distance = levenshtein(guess, target);
      if (distance <= tolerance(target) && distance < bestDistance) bestDistance = distance;
    }
    if (bestDistance < Infinity) return { kind: 'close', spelling: names[0] };
    return { kind: 'wrong' };
  }
}
