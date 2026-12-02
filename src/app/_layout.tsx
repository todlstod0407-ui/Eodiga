import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../components/ui';
import { PrefsProvider, useT } from '../lib/prefs';
import { StoreProvider } from '../lib/store';

export default function RootLayout() {
  return (
    <PrefsProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <AppStack />
      </StoreProvider>
    </PrefsProvider>
  );
}

function AppStack() {
  const t = useT();
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.text,
        headerStyle: { backgroundColor: colors.bg },
        contentStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="welcome" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="guide/[id]" options={{ title: '' }} />
      <Stack.Screen name="chat/[id]" options={{ title: t.titles.chat }} />
      <Stack.Screen name="checkout" options={{ title: t.titles.checkout, presentation: 'modal' }} />
      <Stack.Screen name="apply" options={{ title: t.titles.apply }} />
      <Stack.Screen name="host/index" options={{ title: t.titles.host }} />
      <Stack.Screen name="host/chat/[travelerId]" options={{ title: '' }} />
    </Stack>
  );
}
