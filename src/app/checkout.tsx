import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, Card, colors, Field, s } from '../components/ui';
import { PASSES } from '../lib/seed';
import { useT } from '../lib/prefs';
import { useStore } from '../lib/store';
import type { PassPlan } from '../lib/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Checkout() {
  const { guideId } = useLocalSearchParams<{ guideId?: string }>();
  const { email, submitEmail, reservePass, activePass, track } = useStore();
  const t = useT();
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
        <Text style={[s.h1, { textAlign: 'center' }]}>{t.checkout.reservedTitle(t.passes[activePass.plan.id].title)}</Text>
        <Text style={[s.body, { textAlign: 'center', color: colors.sub }]}>
          {t.checkout.reservedBody}
        </Text>
        <Text style={[s.body, { textAlign: 'center' }]}>
          {t.checkout.unlocked}
        </Text>
        <Button
          title={guideId ? t.checkout.backToChat : t.checkout.explore}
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
        {t.checkout.intro}
      </Text>
      {PASSES.map((p) => {
        const active = p.id === selected;
        return (
          <Pressable key={p.id} onPress={() => setSelected(p.id)}>
            <Card style={{ gap: 6, borderWidth: 2, borderColor: active ? colors.primary : colors.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text style={s.h2}>{t.passes[p.id].title}</Text>
                <Text style={[s.h2, { color: colors.primary }]}>${p.priceUsd}</Text>
              </View>
              <Text style={[s.sub, { color: colors.text }]}>{t.passes[p.id].hangouts}</Text>
              {t.passes[p.id].perks.map((perk) => (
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
          label={t.checkout.email}
          value={emailInput}
          onChangeText={setEmailInput}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
      )}

      <Button
        title={t.checkout.reserve(t.passes[plan.id].title, plan.priceUsd)}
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
      <Text style={[s.sub, { textAlign: 'center' }]}>{t.checkout.noCharge}</Text>
    </ScrollView>
  );
}
