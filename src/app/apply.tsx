import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Button, Card, colors, Field, s } from '../components/ui';
import { useStore, type GuideApplication } from '../lib/store';
import { supabase } from '../lib/supabase';

/** Korean university emails end in .ac.kr; .edu covers exchange students. */
const SCHOOL_EMAIL_RE = /^[^\s@]+@([\w-]+\.)+(ac\.kr|edu)$/i;
const DEMO_CODE = '123456';

type Step = 'form' | 'verify' | 'done';

export default function Apply() {
  const { submitGuideApplication } = useStore();
  const [step, setStep] = useState<Step>('form');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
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

  const formValid =
    form.name.trim() &&
    SCHOOL_EMAIL_RE.test(form.schoolEmail.trim()) &&
    form.university.trim() &&
    form.languages.trim() &&
    form.bio.trim().length >= 20;

  const sendCode = async () => {
    setBusy(true);
    try {
      if (supabase) {
        const { error } = await supabase.auth.signInWithOtp({ email: form.schoolEmail.trim().toLowerCase() });
        if (error) throw error;
      }
      setStep('verify');
    } catch (e: any) {
      Alert.alert('인증 메일 전송 실패', e.message ?? String(e));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    try {
      if (supabase) {
        const { error } = await supabase.auth.verifyOtp({
          email: form.schoolEmail.trim().toLowerCase(),
          token: code.trim(),
          type: 'email',
        });
        if (error) throw error;
      } else if (code.trim() !== DEMO_CODE) {
        throw new Error(`데모 모드 인증 코드는 ${DEMO_CODE} 입니다.`);
      }
      await submitGuideApplication(form);
      setStep('done');
    } catch (e: any) {
      Alert.alert('인증 실패', e.message ?? String(e));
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
            {form.schoolEmail.length > 3 && !SCHOOL_EMAIL_RE.test(form.schoolEmail.trim()) && (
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
            <Button title="학교 이메일 인증하기" disabled={!formValid} loading={busy} onPress={sendCode} />
          </>
        ) : (
          <>
            <Text style={s.body}>
              <Text style={{ fontWeight: '700' }}>{form.schoolEmail}</Text> 로 보낸 6자리 코드를 입력하세요.
            </Text>
            {!supabase && <Text style={s.sub}>데모 모드: 코드 {DEMO_CODE}</Text>}
            <Field label="인증 코드" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} placeholder="000000" />
            <Button title="인증하고 지원하기" disabled={code.trim().length !== 6} loading={busy} onPress={verify} />
            <Button variant="ghost" title="이메일 다시 입력" onPress={() => setStep('form')} />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
