import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

import type { Catch } from '@/lib/locker';

import { catchData, catchFromData } from '../sync';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

test('catches sync without their photo or place', () => {
  const item: Catch = {
    id: 'abc', asset: 'Countries/France', packID: 'world-countries', regionID: 'FR',
    caughtAt: 1_790_000_000_000, photo: 'locker/abc.jpg', place: 'Lyon, France',
  };
  const data = catchData(item);
  expect(Object.keys(data).sort()).toEqual(['asset', 'caughtAt', 'packID', 'regionID']);
  expect(catchFromData(data, 'abc')).toEqual({ ...item, photo: null, place: null });
  expect(catchFromData({ asset: 1 }, 'bad')).toBeNull();
});
