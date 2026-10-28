import { Stack } from 'expo-router';

export default function FavouritesLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="index" options={{ title: 'Favourites', headerLargeTitle: true }} />
    </Stack>
  );
}
