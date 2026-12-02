import { Link, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Button, Card, colors, Field, s } from '../../components/ui';
import { formatTime, toThreads, travelerLabel, useGuideMessages, useMyGuide, type MyGuide } from '../../lib/guideMode';
import { supabase } from '../../lib/supabase';

export default function GuideHome() {
  const me = useMyGuide();

  if (!supabase) {
    return (
      <View style={{ padding: 24, gap: 12 }}>
        <Text style={s.h2}>가이드 모드</Text>
        <Text style={s.body}>데모 모드에서는 가이드 로그인을 쓸 수 없어요. Supabase를 연결하면 사용할 수 있어요.</Text>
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
        <Text style={[s.h2, { textAlign: 'center' }]}>지원서를 검토하고 있어요</Text>
        <Text style={[s.body, { textAlign: 'center', color: colors.sub }]}>
          승인되면 이 화면에서 여행자 메시지를 받을 수 있어요. ({me.email})
        </Text>
        <Button variant="ghost" title="로그아웃" onPress={() => supabase!.auth.signOut()} />
      </View>
    );
  }
  return <GuideLogin signedInEmail={me.email} />;
}

/** Guides log in with the same school email + emailed code they applied with. */
function GuideLogin({ signedInEmail }: { signedInEmail: string | null }) {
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
      setError(
        error.status === 429
          ? '메일을 너무 자주 요청했어요. 1분 뒤 다시 시도해 주세요.'
          : '가이드로 지원한 학교 이메일이 아니에요. 먼저 가이드 지원을 해주세요.',
      );
      return;
    }
    setStep('code');
  };

  const verify = async () => {
    setBusy(true);
    setError(null);
    const { error } = await supabase!.auth.verifyOtp({ email: clean, token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) setError('코드가 맞지 않거나 만료됐어요. 최신 메일의 코드를 확인해 주세요.');
    // on success the session changes and GuideHome re-renders with the inbox
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
        <Text style={s.h1}>가이드 로그인</Text>
        <Text style={[s.body, { color: colors.sub }]}>지원할 때 인증한 학교 이메일로 로그인하세요.</Text>
        {signedInEmail && (
          <Card>
            <Text style={s.sub}>
              {signedInEmail} 은(는) 아직 승인된 가이드 계정이 아니에요.
            </Text>
          </Card>
        )}
        {step === 'email' ? (
          <>
            <Field
              label="학교 이메일"
              value={email}
              onChangeText={setEmail}
              placeholder="you@hufs.ac.kr"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {error && <Text style={[s.sub, { color: colors.warn }]}>{error}</Text>}
            <Button title="로그인 코드 받기" disabled={!clean.includes('@')} loading={busy} onPress={send} />
          </>
        ) : (
          <>
            <Text style={s.body}>
              <Text style={{ fontWeight: '700' }}>{clean}</Text> 로 보낸 코드를 입력하세요. 메일이 안 보이면 스팸함을 확인해 주세요.
            </Text>
            <Field
              label="인증 코드"
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              maxLength={8}
              placeholder="00000000"
              autoComplete="one-time-code"
            />
            {error && <Text style={[s.sub, { color: colors.warn }]}>{error}</Text>}
            <Button title="로그인" disabled={!/^\d{6,8}$/.test(code)} loading={busy} onPress={verify} />
            <Button variant="ghost" title="이메일 다시 입력" disabled={busy} onPress={() => setStep('email')} />
          </>
        )}
        <Link href="/apply" style={[s.sub, { textAlign: 'center', marginTop: 12 }]}>
          아직 가이드가 아니라면? <Text style={{ color: colors.primary, fontWeight: '700' }}>가이드 지원하기 →</Text>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Inbox({ guide }: { guide: MyGuide }) {
  const { messages, loading } = useGuideMessages(guide.id);
  const threads = toThreads(messages);

  return (
    <FlatList
      data={threads}
      keyExtractor={(t) => t.travelerId}
      contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
      ListHeaderComponent={
        <View style={{ gap: 6, marginBottom: 6 }}>
          <Text style={s.h1}>안녕하세요, {guide.name}님 👋</Text>
          <Text style={[s.body, { color: colors.sub }]}>
            {guide.active ? '여행자들이 보낸 메시지예요.' : '프로필이 비공개 상태예요. 여행자 목록에 노출되지 않아요.'}
          </Text>
        </View>
      }
      ListEmptyComponent={
        loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
        ) : (
          <Text style={[s.sub, { textAlign: 'center', marginTop: 40 }]}>
            아직 받은 메시지가 없어요.{'\n'}여행자가 메시지를 보내면 여기에 바로 나타나요.
          </Text>
        )
      }
      renderItem={({ item: t }) => (
        <Pressable onPress={() => router.push({ pathname: '/host/chat/[travelerId]', params: { travelerId: t.travelerId, guideId: guide.id } })}>
          <Card style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={s.h2}>{travelerLabel(t.travelerId)}</Text>
              <Text style={s.sub}>{formatTime(t.last.createdAt)}</Text>
            </View>
            <Text style={s.sub} numberOfLines={1}>
              {t.last.from === 'guide' ? '나: ' : ''}
              {t.last.text}
            </Text>
            {t.last.from === 'traveler' && <Text style={[s.sub, { color: colors.primary, fontWeight: '700' }]}>답장 필요</Text>}
          </Card>
        </Pressable>
      )}
      ListFooterComponent={
        <Button variant="ghost" title="로그아웃" style={{ marginTop: 20 }} onPress={() => supabase!.auth.signOut()} />
      }
    />
  );
}
