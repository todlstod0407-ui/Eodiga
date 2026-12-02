import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Avatar, Button, Card, Chip, colors, Field, s, VerifiedBadge } from '../../components/ui';
import { useStore } from '../../lib/store';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function GuideDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { guides, email, submitEmail, activePass, track } = useStore();
  const guide = guides.find((g) => g.id === id);
  const [input, setInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (guide) track('view_guide', { guideId: guide.id });
  }, [guide, track]);

  if (!guide) {
    return (
      <View style={{ padding: 24 }}>
        <Text style={s.body}>This buddy is no longer available.</Text>
      </View>
    );
  }

  const unlocked = !!email;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: guide.name }} />
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Avatar name={guide.name} color={guide.avatarColor} size={96} />
        <Text style={s.h1}>
          {guide.age ? `${guide.name}, ${guide.age}` : guide.name}
        </Text>
        <Text style={s.sub}>
          {guide.university} · {guide.major}
        </Text>
        <VerifiedBadge verified={guide.verified} />
        <Text style={s.sub}>
          {guide.rating == null ? '✨ New buddy' : `★ ${guide.rating.toFixed(1)} · ${guide.hangouts} hangouts`} · 📍 {guide.area}
        </Text>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {guide.languages.map((l) => (
          <Chip key={l} label={`🗣 ${l}`} />
        ))}
        {guide.interests.map((i) => (
          <Chip key={i} label={i} />
        ))}
      </View>

      {unlocked ? (
        <>
          <Card style={{ gap: 8 }}>
            <Text style={s.h2}>About me</Text>
            <Text style={s.body}>{guide.bio}</Text>
          </Card>
          {guide.favoriteSpots.length > 0 && (
            <Card style={{ gap: 8 }}>
              <Text style={s.h2}>Where I’d take you</Text>
              {guide.favoriteSpots.map((spot) => (
                <Text key={spot} style={s.body}>
                  • {spot}
                </Text>
              ))}
            </Card>
          )}
          <Button title={`Message ${guide.name}`} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: guide.id } })} />
          {!activePass && (
            <Button
              variant="ghost"
              title="Get a pass to hang out"
              onPress={() => router.push({ pathname: '/checkout', params: { guideId: guide.id } })}
            />
          )}
        </>
      ) : (
        <Card style={{ gap: 12 }}>
          <Text style={s.h2}>See {guide.name}’s full profile</Text>
          <Text style={[s.body, { color: colors.sub }]}>
            Enter your email to unlock favorite spots and messaging. We’ll only use it for your trip.
          </Text>
          <Field
            label="Email"
            value={input}
            onChangeText={setInput}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <Button
            title="Unlock profile"
            disabled={!EMAIL_RE.test(input.trim())}
            loading={saving}
            onPress={async () => {
              setSaving(true);
              try {
                await submitEmail(input);
              } finally {
                setSaving(false);
              }
            }}
          />
        </Card>
      )}
    </ScrollView>
  );
}
