import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import type { ColorValue } from 'react-native';
import { colors } from '../../components/ui';
import { usePrefs } from '../../lib/prefs';

type IconName = keyof typeof Ionicons.glyphMap;
const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} color={typeof color === 'number' || color == null ? undefined : color} size={size} />;
  };

export default function TabsLayout() {
  const { ready, role, t } = usePrefs();

  if (!ready) return null; // reading the saved role
  if (role === null) return <Redirect href="/welcome" />;
  if (role === 'guide') return <Redirect href="/host" />;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.tabs.explore, headerShown: false, tabBarIcon: icon('compass-outline') }} />
      <Tabs.Screen name="chats" options={{ title: t.tabs.chats, tabBarIcon: icon('chatbubbles-outline') }} />
      <Tabs.Screen name="me" options={{ title: t.tabs.me, tabBarIcon: icon('airplane-outline') }} />
    </Tabs>
  );
}
