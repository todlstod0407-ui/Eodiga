import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, Card, colors, Field, s } from '../components/ui';
import { PASSES } from '../lib/seed';
import { useStore } from '../lib/store';
import type { PassPlan } from '../lib/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Checkout() {
  const { guideId } = useLocalSearchParams<{ guideId?: string }>();
  const { email, submitEmail, reservePass, activePass, track } = useStore();
  const [selected, setSelected] = useState<PassPlan['id']>('three');
  const [emailInput, setEmailInput] = useState(email ?? '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    track('checkout_view', { guideId });
  }, [guideId, track]);

  if (activePass) {
    return (
      <View style={{ flex: 1, padding: 24, gap: 16, justifyContent: 'center' }}>
        <Text style={{ fontSize: 56, textAlign: 'center' }}>🎉</Text>
        <Text style={[s.h1, { textAlign: 'center' }]}>Your {activePass.plan.title} is reserved</Text>
        <Text style={[s.body, { textAlign: 'center', color: colors.sub }]}>
          We’re onboarding buddies for your dates. You haven’t been charged — we’ll email you to confirm before any
          payment.
        </Text>
        <Text style={[s.body, { textAlign: 'center' }]}>
          Messaging is fully unlocked, so you can swap contacts with your buddy.
        </Text>
        <Button
          title={guideId ? 'Back to chat' : 'Explore buddies'}
          onPress={() => {
            router.back();
            if (guideId) router.push({ pathname: '/chat/[id]', params: { id: guideId } });
          }}
        />
      </View>
    );
  }

  const plan = PASSES.find((p) => p.id === selected)!;
  const needsEmail = !email;
  const canPay = !needsEmail || EMAIL_RE.test(emailInput.trim());

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
      <Text style={[s.body, { color: colors.sub }]}>
        One price per trip — meet the same buddy again or try someone new, no extra fees.
      </Text>
      {PASSES.map((p) => {
        const active = p.id === selected;
        return (
          <Pressable key={p.id} onPress={() => setSelected(p.id)}>
            <Card style={{ gap: 6, borderWidth: 2, borderColor: active ? colors.primary : colors.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text style={s.h2}>{p.title}</Text>
                <Text style={[s.h2, { color: colors.primary }]}>${p.priceUsd}</Text>
              </View>
              <Text style={[s.sub, { color: colors.text }]}>{p.hangouts}</Text>
              {p.perks.map((perk) => (
                <Text key={perk} style={s.sub}>
                  ✓ {perk}
                </Text>
              ))}
            </Card>
          </Pressable>
        );
      })}

      {needsEmail && (
        <Field
          label="Email for your booking"
          value={emailInput}
          onChangeText={setEmailInput}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
      )}

      <Button
        title={`Reserve ${plan.title} · $${plan.priceUsd}`}
        disabled={!canPay}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          try {
            if (needsEmail) await submitEmail(emailInput);
            await reservePass(plan.id);
          } finally {
            setBusy(false);
          }
        }}
      />
      <Text style={[s.sub, { textAlign: 'center' }]}>No charge today. Full refund if your buddy doesn’t show.</Text>
    </ScrollView>
  );
}
