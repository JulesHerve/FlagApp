/** A source of random numbers in [0, 1), like Math.random. */
export type Random = () => number;

const MASK = (1n << 64n) - 1n;

/**
 * A deterministic generator (SplitMix64), so every device picks the same daily challenge
 * and flag of the day for a given date.
 */
export function seededRandom(seed: bigint): Random {
  let state = seed & MASK;
  return () => {
    state = (state + 0x9e3779b97f4a7c15n) & MASK;
    let z = state;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK;
    z ^= z >> 31n;
    // The top 53 bits make an evenly spread double.
    return Number(z >> 11n) / 2 ** 53;
  };
}

/** A seed for a given day, mixed with a per-feature salt. */
export function daySeed(day: number, salt: bigint): bigint {
  return (BigInt(day) * salt) & MASK;
}

/** A shuffled copy (Fisher–Yates). */
export function shuffled<T>(items: readonly T[], random: Random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** A stable sort that doesn't mutate its input. */
export function sortedBy<T>(items: readonly T[], compare: (a: T, b: T) => number): T[] {
  return [...items].sort(compare);
}

/** Compares tuples of numbers and strings, element by element. */
export function compareTuples(a: readonly (number | string)[], b: readonly (number | string)[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return a.length - b.length;
}

const DAY_MS = 86_400_000;
const EPOCH_2001 = Date.UTC(2001, 0, 1);

/** Days since 1 January 2001 in the device's time zone. */
export function dayNumber(date: Date): number {
  return Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - EPOCH_2001) / DAY_MS);
}

/** Midnight at the start of the date's day, local time. */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, date.getHours(),
    date.getMinutes(), date.getSeconds(), date.getMilliseconds());
}
