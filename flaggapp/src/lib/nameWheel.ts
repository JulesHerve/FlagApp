import type { Random } from './random';
import { randomName } from './social';

/**
 * The display-name wheel: which approved names are on it, and where it stops. The pointer is
 * on the right, so the name it lands on reads the right way up. Slice 0 starts centred on the
 * pointer, and the slices follow clockwise.
 */
export const WHEEL_SLICES = 12;
/** Whole turns before it slows to a stop. */
const TURNS = 5;

/** Different approved names to put on the wheel, never the one you already have. */
export function wheelNames(current?: string | null, random: Random = Math.random): string[] {
  const names = new Set<string>();
  while (names.size < WHEEL_SLICES) {
    const name = randomName(random);
    if (name !== current) names.add(name);
  }
  return [...names];
}

/** The slice under the pointer when the wheel has turned `degrees` clockwise. */
export function sliceAt(degrees: number): number {
  const slice = 360 / WHEEL_SLICES;
  return ((Math.round(-degrees / slice) % WHEEL_SLICES) + WHEEL_SLICES) % WHEEL_SLICES;
}

/**
 * How far to turn the wheel in total for its next spin: at least five more turns, stopping at
 * a random place inside a random slice (never on a line between two names).
 */
export function nextStop(from: number, random: Random = Math.random): number {
  const slice = 360 / WHEEL_SLICES;
  const winner = Math.floor(random() * WHEEL_SLICES);
  const within = (random() - 0.5) * 0.7 * slice;
  const start = Math.ceil(from / 360) * 360;
  return start + TURNS * 360 + (WHEEL_SLICES - winner) * slice + within;
}
