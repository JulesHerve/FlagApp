import { ACHIEVEMENT_GROUPS, ACHIEVEMENTS, groupOf, nextInGroup } from '../achievements';

test('every achievement is in exactly one group', () => {
  const grouped = ACHIEVEMENT_GROUPS.flatMap((group) => group.ids);
  expect(new Set(grouped).size).toBe(grouped.length);
  expect([...grouped].sort()).toEqual(ACHIEVEMENTS.map((a) => a.id).sort());
});

test('the next goal comes from the same group', () => {
  expect(groupOf('streak-3').id).toBe('streaks');
  expect(nextInGroup('streak-3', new Set(['streak-3']))?.id).toBe('streak-7');
  expect(nextInGroup('streak-3', new Set(['streak-3', 'streak-7']))?.id).toBe('streak-30');
});
