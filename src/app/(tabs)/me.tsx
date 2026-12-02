import { router } from 'expo-router';
import { ScrollView, Text } from 'react-native';
import { Button, Card, colors, s } from '../../components/ui';
import { useStore } from '../../lib/store';

export default function MyTrip() {
  const { activePass, email } = useStore();

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card style={{ gap: 8 }}>
        <Text style={s.h2}>Your pass</Text>
        {activePass ? (
          <>
            <Text style={[s.body, { color: colors.ok, fontWeight: '700' }]}>{activePass.plan.title} · reserved</Text>
            <Text style={s.sub}>{activePass.plan.hangouts}</Text>
            {activePass.plan.perks.map((p) => (
              <Text key={p} style={s.sub}>
                ✓ {p}
              </Text>
            ))}
          </>
        ) : (
          <>
            <Text style={[s.body, { color: colors.sub }]}>No pass yet. A pass covers your whole trip — meet as many buddies as you like.</Text>
            <Button title="See passes" onPress={() => router.push('/checkout')} />
          </>
        )}
      </Card>

      <Card style={{ gap: 8 }}>
        <Text style={s.h2}>Safety</Text>
        <Text style={s.sub}>✓ Every buddy is verified with a Korean university email</Text>
        <Text style={s.sub}>✓ Share live location during a hangout (coming soon)</Text>
        <Text style={s.sub}>✓ Full refund if your buddy doesn’t show</Text>
      </Card>

      <Card style={{ gap: 4 }}>
        <Text style={s.h2}>Account</Text>
        <Text style={s.sub}>{email ?? 'Not signed in — add your email on any buddy profile.'}</Text>
      </Card>

      <Button variant="ghost" title="I'm a Korean student — become a buddy" onPress={() => router.push('/apply')} />
      <Button variant="ghost" title="가이드 로그인 (Buddy login)" onPress={() => router.push('/host')} />
    </ScrollView>
  );
}
