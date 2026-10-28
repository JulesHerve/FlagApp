import { Stack } from 'expo-router';

export default function LockerLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: 'Locker', headerLargeTitle: true }} />
      <Stack.Screen name="dex/[id]" options={{ title: '' }} />
      <Stack.Screen name="catch/[id]" options={{ title: '' }} />
    </Stack>
  );
}
