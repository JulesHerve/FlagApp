import { nextStop, sliceAt, WHEEL_SLICES, wheelNames } from '../nameWheel';
import { seededRandom } from '../random';
import { isApprovedName } from '../social';

describe('the name wheel', () => {
  it('has different approved names on it, never your current one', () => {
    const random = seededRandom(1n);
    for (let i = 0; i < 300; i++) {
      const names = wheelNames('Crimson Pennant', random);
      expect(names).toHaveLength(WHEEL_SLICES);
      expect(new Set(names).size).toBe(WHEEL_SLICES);
      expect(names.every(isApprovedName)).toBe(true);
      expect(names).not.toContain('Crimson Pennant');
    }
  });

  it('reads the slice under the pointer', () => {
    const slice = 360 / WHEEL_SLICES;
    expect(sliceAt(0)).toBe(0);
    // Turning clockwise brings the slice before it to the pointer.
    expect(sliceAt(slice)).toBe(WHEEL_SLICES - 1);
    expect(sliceAt(-slice)).toBe(1);
    expect(sliceAt(720 + slice * 0.4)).toBe(0);
  });

  it('always turns forwards, stops clear of the lines, and lands evenly', () => {
    const random = seededRandom(2n);
    const slice = 360 / WHEEL_SLICES;
    const counts = Array(WHEEL_SLICES).fill(0);
    let degrees = 0;
    for (let i = 0; i < 6000; i++) {
      const next = nextStop(degrees, random);
      expect(next - degrees).toBeGreaterThanOrEqual(5 * 360);
      expect(next - degrees).toBeLessThan(8 * 360);
      const off = Math.abs(next / slice - Math.round(next / slice));
      expect(off).toBeLessThan(0.36);
      counts[sliceAt(next)]++;
      degrees = next;
    }
    for (const count of counts) expect(Math.abs(count - 500)).toBeLessThan(110);
  });
});
