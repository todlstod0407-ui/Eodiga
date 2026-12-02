import { router } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import { Button, Card, colors, s } from '../../components/ui';
import { usePrefs } from '../../lib/prefs';
import { useStore } from '../../lib/store';

export default function MyTrip() {
  const { activePass, email } = useStore();
  const { t, setRole } = usePrefs();
  const pass = activePass ? t.passes[activePass.plan.id] : null;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card style={{ gap: 8 }}>
        <Text style={s.h2}>{t.me.pass}</Text>
        {pass ? (
          <>
            <Text style={[s.body, { color: colors.ok, fontWeight: '700' }]}>{t.me.reserved(pass.title)}</Text>
            <Text style={s.sub}>{pass.hangouts}</Text>
            {pass.perks.map((p) => (
              <Text key={p} style={s.sub}>
                ✓ {p}
              </Text>
            ))}
          </>
        ) : (
          <>
            <Text style={[s.body, { color: colors.sub }]}>{t.me.noPass}</Text>
            <Button title={t.me.seePasses} onPress={() => router.push('/checkout')} />
          </>
        )}
      </Card>

      <Card style={{ gap: 8 }}>
        <Text style={s.h2}>{t.me.safety}</Text>
        <Text style={s.sub}>{t.me.safety1}</Text>
        <Text style={s.sub}>{t.me.safety2}</Text>
        <Text style={s.sub}>{t.me.safety3}</Text>
      </Card>

      <Card style={{ gap: 4 }}>
        <Text style={s.h2}>{t.me.account}</Text>
        <Text style={s.sub}>{email ?? t.me.notSignedIn}</Text>
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={s.h2}>{t.common.language}</Text>
        <LanguageSwitch />
      </Card>

      <Button
        variant="ghost"
        title={t.me.switchToGuide}
        onPress={() => {
          setRole('guide');
          router.replace('/host');
        }}
      />
    </ScrollView>
  );
}
