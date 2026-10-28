import { initialReviewState, Mastery, masteryOf, MINIMUM_EASE, RELEARN_DELAY_MS, review, ReviewGrade } from '../srs';

const now = 1_700_000_000_000;

test('correct answers grow the interval', () => {
  let state = review(initialReviewState(now), ReviewGrade.Good, now);
  expect(state.intervalDays).toBe(1);
  expect(state.repetitions).toBe(1);
  state = review(state, ReviewGrade.Good, now);
  expect(state.intervalDays).toBe(3);
  state = review(state, ReviewGrade.Good, now);
  expect(state.intervalDays).toBeGreaterThan(3);
  expect(Math.abs(state.intervalDays - Math.round(3 * state.ease))).toBeLessThanOrEqual(1);
  expect(state.due).toBe(now + state.intervalDays * 86_400_000);
});

test('a wrong answer resets and comes back soon', () => {
  let state = initialReviewState(now);
  for (let i = 0; i < 4; i++) state = review(state, ReviewGrade.Good, now);
  const easeBefore = state.ease;
  state = review(state, ReviewGrade.Again, now);
  expect(state.repetitions).toBe(0);
  expect(state.lapses).toBe(1);
  expect(state.intervalDays).toBe(0);
  expect(state.due).toBe(now + RELEARN_DELAY_MS);
  expect(state.ease).toBeLessThan(easeBefore);
});

test('ease never drops below the minimum', () => {
  let state = initialReviewState(now);
  for (let i = 0; i < 20; i++) state = review(state, ReviewGrade.Again, now);
  expect(state.ease).toBe(MINIMUM_EASE);
});

test('mastery buckets', () => {
  expect(masteryOf(null)).toBe(Mastery.New);
  expect(masteryOf(initialReviewState(now))).toBe(Mastery.New);
  expect(masteryOf({ intervalDays: 1, lastReviewed: now })).toBe(Mastery.Learning);
  expect(masteryOf({ intervalDays: 6, lastReviewed: now })).toBe(Mastery.Familiar);
  expect(masteryOf({ intervalDays: 30, lastReviewed: now })).toBe(Mastery.Mastered);
});
