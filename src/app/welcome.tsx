import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { colors, s } from '../components/ui';
import { usePrefs, type Role } from '../lib/prefs';

/** First screen: pick traveler or guide. The choice is remembered on the device. */
export default function Welcome() {
  const { t, setRole } = usePrefs();

  const choose = (role: Role) => {
    setRole(role);
    router.replace(role === 'traveler' ? '/' : '/host');
  };

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, flexGrow: 1, justifyContent: 'center' }}>
        <View style={{ alignItems: 'flex-end' }}>
          <LanguageSwitch />
        </View>

        <View style={{ gap: 6, marginVertical: 12 }}>
          <Text style={{ fontSize: 36, fontWeight: '800', color: colors.primary, letterSpacing: -0.5 }}>
            Eodiga <Text style={{ fontSize: 18, fontWeight: '600', color: colors.sub }}>{t.common.brandSub}</Text>
          </Text>
          <Text style={[s.body, { color: colors.sub }]}>{t.welcome.tagline}</Text>
        </View>

        <Text style={s.h2}>{t.welcome.question}</Text>

        <RoleCard emoji="🧳" title={t.welcome.travelerTitle} body={t.welcome.travelerBody} onPress={() => choose('traveler')} />
        <RoleCard emoji="🎓" title={t.welcome.guideTitle} body={t.welcome.guideBody} onPress={() => choose('guide')} />

        <Text style={[s.sub, { textAlign: 'center' }]}>{t.welcome.footnote}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function RoleCard({ emoji, title, body, onPress }: { emoji: string; title: string; body: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        gap: 14,
        alignItems: 'center',
        padding: 18,
        borderRadius: 18,
        backgroundColor: colors.card,
        borderWidth: 1.5,
        borderColor: pressed ? colors.primary : colors.line,
      })}
    >
      <Text style={{ fontSize: 36 }}>{emoji}</Text>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={s.h2}>{title}</Text>
        <Text style={s.sub}>{body}</Text>
      </View>
      <Text style={{ fontSize: 22, color: colors.primary }}>›</Text>
    </Pressable>
  );
}
