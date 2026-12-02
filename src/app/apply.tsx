import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Button, Card, colors, Field, s } from '../components/ui';
import { useStore, type GuideApplication } from '../lib/store';
import { supabase } from '../lib/supabase';

/** Korean university emails end in .ac.kr; .edu covers exchange students. */
const SCHOOL_EMAIL_RE = /^[^\s@]+@([\w-]+\.)+(ac\.kr|edu)$/i;
/** Where the confirmation link in the email lands (landing/index.html, deployed on Vercel). */
const VERIFIED_PAGE_URL = 'https://eodiga-blue.vercel.app';

type Step = 'form' | 'verify' | 'done';

export default function Apply() {
  const { submitGuideApplication } = useStore();
  const [step, setStep] = useState<Step>('form');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState<GuideApplication>({
    name: '',
    schoolEmail: '',
    university: '',
    major: '',
    languages: '',
    area: '',
    bio: '',
  });
  const set = (k: keyof GuideApplication) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const email = form.schoolEmail.trim().toLowerCase();

  const formValid =
    form.name.trim() &&
    SCHOOL_EMAIL_RE.test(email) &&
    form.university.trim() &&
    form.languages.trim() &&
    form.bio.trim().length >= 20;

  /** Emails a one-time confirmation link to the school address. */
  const sendLink = async (resend = false) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (supabase) {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: VERIFIED_PAGE_URL },
        });
        if (error) throw error;
      }
      setStep('verify');
      if (resend) setNotice('인증 메일을 다시 보냈어요.');
    } catch (e: any) {
      setError(
        e?.status === 429
          ? '메일을 너무 자주 요청했어요. 1분 뒤 다시 시도해 주세요.'
          : `인증 메일 전송 실패: ${e?.message ?? String(e)}`,
      );
    } finally {
      setBusy(false);
    }
  };

  /** After the student clicked the link, confirm it server-side and store the application. */
  const confirmAndApply = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (supabase) {
        const { data, error } = await supabase.rpc('school_email_confirmed', { p_email: email });
        if (error) throw error;
        if (!data) {
          setError('아직 인증이 확인되지 않았어요. 메일의 "Confirm email address" 링크를 눌렀는지 확인해 주세요.');
          return;
        }
      }
      await submitGuideApplication(form);
      setStep('done');
    } catch (e: any) {
      setError(`지원서 저장 실패: ${e?.message ?? String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  if (step === 'done') {
    return (
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
        <Text style={{ fontSize: 56, textAlign: 'center' }}>🙌</Text>
        <Text style={[s.h1, { textAlign: 'center' }]}>지원 완료!</Text>
        <Text style={[s.body, { textAlign: 'center', color: colors.sub }]}>
          학교 인증이 끝났어요. 프로필 검토 후 24시간 안에 승인 메일을 보내드릴게요.
        </Text>
        <Button title="확인" onPress={() => router.back()} />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 6, backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
          <Text style={s.h2}>외국인 친구 사귀면서 용돈 벌기</Text>
          <Text style={s.sub}>💸 만남 1회(4~5시간) 50,000원 · 수수료 0%</Text>
          <Text style={s.sub}>📜 활동 증명서 발급 (외국인 가이드 횟수·평점) — 스펙으로 활용</Text>
          <Text style={s.sub}>🛡 노쇼 보상 · 정산 보장</Text>
        </Card>

        {step === 'form' ? (
          <>
            <Field label="이름" value={form.name} onChangeText={set('name')} placeholder="홍길동" />
            <Field
              label="학교 이메일 (.ac.kr)"
              value={form.schoolEmail}
              onChangeText={set('schoolEmail')}
              placeholder="you@hufs.ac.kr"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {form.schoolEmail.length > 3 && !SCHOOL_EMAIL_RE.test(email) && (
              <Text style={[s.sub, { color: colors.warn }]}>학교 이메일(.ac.kr 또는 .edu)만 사용할 수 있어요.</Text>
            )}
            <Field label="학교" value={form.university} onChangeText={set('university')} placeholder="한국외국어대학교" />
            <Field label="전공" value={form.major} onChangeText={set('major')} placeholder="영어통번역학" />
            <Field label="가능한 언어 (쉼표로 구분)" value={form.languages} onChangeText={set('languages')} placeholder="Korean, English" />
            <Field label="주 활동 지역" value={form.area} onChangeText={set('area')} placeholder="홍대 · 연남" />
            <Field
              label="자기소개 (영어로, 20자 이상)"
              value={form.bio}
              onChangeText={set('bio')}
              placeholder="Tell travelers what kind of local experience you'd show them."
              multiline
            />
            {error && <Text style={[s.sub, { color: colors.warn }]}>{error}</Text>}
            <Button title="학교 이메일 인증하기" disabled={!formValid} loading={busy} onPress={() => sendLink()} />
          </>
        ) : (
          <>
            <Card style={{ gap: 10 }}>
              <Text style={s.h2}>📩 메일함을 확인해 주세요</Text>
              <Text style={s.body}>
                <Text style={{ fontWeight: '700' }}>{email}</Text> 로 인증 메일을 보냈어요.
              </Text>
              <Text style={s.body}>
                1. 메일의 <Text style={{ fontWeight: '700' }}>“Confirm email address”</Text> 링크를 누르세요{'\n'}
                2. “인증 완료” 화면이 뜨면 여기로 돌아와 아래 버튼을 누르세요
              </Text>
              <Text style={s.sub}>메일이 안 보이면 스팸함을 확인해 주세요. (보낸 사람: Eodiga) 링크는 1시간 동안 유효해요.</Text>
              {!supabase && <Text style={s.sub}>데모 모드: 바로 버튼을 눌러도 돼요.</Text>}
            </Card>
            {notice && <Text style={[s.sub, { color: colors.ok }]}>{notice}</Text>}
            {error && <Text style={[s.sub, { color: colors.warn }]}>{error}</Text>}
            <Button title="인증 완료했어요" loading={busy} onPress={confirmAndApply} />
            <Button variant="ghost" title="메일 다시 보내기" disabled={busy} onPress={() => sendLink(true)} />
            <Button variant="ghost" title="이메일 다시 입력" disabled={busy} onPress={() => { setError(null); setStep('form'); }} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
