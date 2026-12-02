import { Link, Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { LanguageSwitch } from '../../components/LanguageSwitch';
import { Button, Card, colors, Field, s } from '../../components/ui';
import { formatTime, shortTravelerId, toThreads, useGuideMessages, useMyGuide, type MyGuide } from '../../lib/guideMode';
import { usePrefs } from '../../lib/prefs';
import { supabase } from '../../lib/supabase';

export default function GuideHome() {
  const { ready, role, t } = usePrefs();
  const me = useMyGuide();

  if (!ready) return null;
  if (role === null) return <Redirect href="/welcome" />;
  if (role === 'traveler') return <Redirect href="/" />;

  if (!supabase) {
    return (
      <View style={{ padding: 24, gap: 12 }}>
        <Text style={s.h2}>{t.titles.host}</Text>
        <Text style={s.body}>{t.host.demoUnavailable}</Text>
        <ModeFooter />
      </View>
    );
  }
  if (me.loading) {
    return <ActivityIndicator style={{ marginTop: 60 }} color={colors.primary} />;
  }
  if (me.guide) return <Inbox guide={me.guide} />;
  if (me.status === 'pending') {
    return (
      <View style={{ padding: 24, gap: 12 }}>
        <Text style={{ fontSize: 48, textAlign: 'center' }}>⏳</Text>
        <Text style={[s.h2, { textAlign: 'center' }]}>{t.host.pendingTitle}</Text>
        <Text style={[s.body, { textAlign: 'center', color: colors.sub }]}>{t.host.pendingBody(me.email ?? '')}</Text>
        <Button variant="ghost" title={t.host.logout} onPress={() => supabase!.auth.signOut()} />
        <ModeFooter />
      </View>
    );
  }
  return <GuideLogin signedInEmail={me.email} />;
}

/** Language + "switch to traveler mode", shown at the bottom of every guide screen. */
function ModeFooter() {
  const { t, setRole } = usePrefs();
  return (
    <View style={{ gap: 12, marginTop: 24, alignItems: 'center' }}>
      <LanguageSwitch />
      <Button
        variant="ghost"
        title={t.host.switchToTraveler}
        style={{ alignSelf: 'stretch' }}
        onPress={() => {
          setRole('traveler');
          router.replace('/');
        }}
      />
    </View>
  );
}

/** Guides log in with the same school email + emailed code they applied with. */
function GuideLogin({ signedInEmail }: { signedInEmail: string | null }) {
  const { t } = usePrefs();
  const h = t.host;
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clean = email.trim().toLowerCase();

  const send = async () => {
    setBusy(true);
    setError(null);
    // shouldCreateUser: false → only people who already applied can log in
    const { error } = await supabase!.auth.signInWithOtp({ email: clean, options: { shouldCreateUser: false } });
    setBusy(false);
    if (error) {
      setError(error.status === 429 ? t.apply.rateLimited : h.notApplicant);
      return;
    }
    setStep('code');
  };

  const verify = async () => {
    setBusy(true);
    setError(null);
    const { error } = await supabase!.auth.verifyOtp({ email: clean, token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) setError(h.badCode);
    // on success the session changes and GuideHome re-renders with the inbox
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Text style={s.h1}>{h.loginTitle}</Text>
        <Text style={[s.body, { color: colors.sub }]}>{h.loginBody}</Text>
        {signedInEmail && (
          <Card>
            <Text style={s.sub}>{h.notApproved(signedInEmail)}</Text>
          </Card>
        )}
        {step === 'email' ? (
          <>
            <Field
              label={h.schoolEmail}
              value={email}
              onChangeText={setEmail}
              placeholder="you@hufs.ac.kr"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {error && <Text style={[s.sub, { color: colors.warn }]}>{error}</Text>}
            <Button title={h.getCode} disabled={!clean.includes('@')} loading={busy} onPress={send} />
          </>
        ) : (
          <>
            <Text style={s.body}>{h.codeSentTo(clean)}</Text>
            <Field
              label={h.code}
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              maxLength={8}
              placeholder="00000000"
              autoComplete="one-time-code"
            />
            {error && <Text style={[s.sub, { color: colors.warn }]}>{error}</Text>}
            <Button title={h.login} disabled={!/^\d{6,8}$/.test(code)} loading={busy} onPress={verify} />
            <Button variant="ghost" title={h.reenter} disabled={busy} onPress={() => setStep('email')} />
          </>
        )}
        <Link href="/apply" style={[s.sub, { textAlign: 'center', marginTop: 12 }]}>
          {h.notYet}
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{h.applyCta}</Text>
        </Link>
        <ModeFooter />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Inbox({ guide }: { guide: MyGuide }) {
  const { t, locale } = usePrefs();
  const h = t.host;
  const { messages, loading } = useGuideMessages(guide.id);
  const threads = toThreads(messages);

  return (
    <FlatList
      data={threads}
      keyExtractor={(th) => th.travelerId}
      contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
      ListHeaderComponent={
        <View style={{ gap: 6, marginBottom: 6 }}>
          <Text style={s.h1}>{h.hello(guide.name)}</Text>
          <Text style={[s.body, { color: colors.sub }]}>{guide.active ? h.inboxActive : h.inboxHidden}</Text>
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : (
          <Text style={[s.sub, { textAlign: 'center', marginTop: 40 }]}>{h.empty}</Text>
        )
      }
      renderItem={({ item: th }) => (
        <Pressable
          onPress={() =>
            router.push({ pathname: '/host/chat/[travelerId]', params: { travelerId: th.travelerId, guideId: guide.id } })
          }
        >
          <Card style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.h2}>{h.traveler(shortTravelerId(th.travelerId))}</Text>
              <Text style={s.sub}>{formatTime(th.last.createdAt, locale)}</Text>
            </View>
            <Text style={s.sub} numberOfLines={1}>
              {th.last.from === 'guide' ? h.mePrefix : ''}
              {th.last.text}
            </Text>
            {th.last.from === 'traveler' && (
              <Text style={[s.sub, { color: colors.primary, fontWeight: '700' }]}>{h.needsReply}</Text>
            )}
          </Card>
        </Pressable>
      )}
      ListFooterComponent={
        <View>
          <Button variant="ghost" title={h.logout} style={{ marginTop: 20 }} onPress={() => supabase!.auth.signOut()} />
          <ModeFooter />
        </View>
      }
    />
  );
}
