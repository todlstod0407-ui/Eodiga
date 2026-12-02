import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../components/ui';
import { StoreProvider } from '../lib/store';

export default function RootLayout() {
  return (
    <StoreProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerStyle: { backgroundColor: colors.bg },
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="guide/[id]" options={{ title: '' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Chat' }} />
        <Stack.Screen name="checkout" options={{ title: 'Choose your pass', presentation: 'modal' }} />
        <Stack.Screen name="apply" options={{ title: 'Become an Eodiga buddy' }} />
        <Stack.Screen name="host/index" options={{ title: '가이드 모드' }} />
        <Stack.Screen name="host/chat/[travelerId]" options={{ title: '' }} />
      </Stack>
    </StoreProvider>
  );
}
