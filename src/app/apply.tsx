import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { Button, Card, Chip, colors, Field, s } from '../components/ui';
import { usePrefs } from '../lib/prefs';
import { useStore, type GuideApplication } from '../lib/store';
import { supabase } from '../lib/supabase';
import { INTERESTS, type Interest } from '../lib/types';

/** Korean university emails end in .ac.kr; .edu covers exchange students. */
const SCHOOL_EMAIL_RE = /^[^\s@]+@([\w-]+\.)+(ac\.kr|edu)$/i;
/** The project's email OTP is 8 digits (Supabase setting); accept 6–8 in case it changes. */
const CODE_RE = /^\d{6,8}$/;
const DEMO_CODE = '12345678';
const MAX_INTERESTS = 3;

type Step = 'form' | 'verify' | 'done';

export default function Apply() {
  const { submitGuideApplication } = useStore();
  const { t, setRole } = usePrefs();
  const a = t.apply;
  const [step, setStep] = useState<Step>('form');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [form, setForm] = useState<GuideApplication>({
    name: '',
    schoolEmail: '',
    university: '',
    major: '',
    languages: '',
    interests: [],
    area: '',
    bio: '',
  });
  const set = (k: Exclude<keyof GuideApplication, 'interests'>) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const toggleInterest = (i: Interest) =>
    setForm((f) => {
      if (f.interests.includes(i)) return { ...f, interests: f.interests.filter((x) => x !== i) };
      if (f.interests.length >= MAX_INTERESTS) return f;
      return { ...f, interests: [...f.interests, i] };
    });
  const email = form.schoolEmail.trim().toLowerCase();

  const formValid =
    form.name.trim() &&
    SCHOOL_EMAIL_RE.test(email) &&
    form.university.trim() &&
    form.languages.trim() &&
    form.interests.length > 0 &&
    form.bio.trim().length >= 20;

  /** Emails a one-time code to the school address. */
  const sendCode = async (resend = false) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (supabase) {
        const { error } = await supabase.auth.signInWithOtp({ email });
        if (error) throw error;
      }
      setStep('verify');
      if (resend) setNotice(a.resent);
    } catch (e: any) {
      setError(e?.status === 429 ? a.rateLimited : a.sendFailed(e?.message ?? String(e)));
    } finally {
      setBusy(false);
    }
  };

  /** Checks the emailed code, then stores the application (RLS re-checks the email is confirmed). */
  const verifyAndApply = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (supabase) {
        const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: 'email' });
        if (error) {
          setError(a.badCode);
          return;
        }
      } else if (code.trim() !== DEMO_CODE) {
        setError(a.demoBadCode(DEMO_CODE));
        return;
      }
      await submitGuideApplication(form);
      setStep('done');
    } catch (e: any) {
      setError(a.saveFailed(e?.message ?? String(e)));
    } finally {
      setBusy(false);
    }
  };

  if (step === 'done') {
    return (
      <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
        <Text style={{ fontSize: 56, textAlign: 'center' }}>🙌</Text>
        <Text style={[s.h1, { textAlign: 'center' }]}>{a.doneTitle}</Text>
        <Text style={[s.body, { textAlign: 'center', color: colors.sub }]}>{a.doneBody}</Text>
        <Button
          title={a.toGuideMode}
          onPress={() => {
            setRole('guide');
            router.replace('/host');
          }}
        />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Card style={{ gap: 6, backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
          <Text style={s.h2}>{a.pitchTitle}</Text>
          <Text style={s.sub}>{a.pitch1}</Text>
          <Text style={s.sub}>{a.pitch2}</Text>
          <Text style={s.sub}>{a.pitch3}</Text>
        </Card>

        {step === 'form' ? (
          <>
            <Field label={a.name} value={form.name} onChangeText={set('name')} placeholder={a.namePh} />
            <Field
              label={a.schoolEmail}
              value={form.schoolEmail}
              onChangeText={set('schoolEmail')}
              placeholder="you@hufs.ac.kr"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            {form.schoolEmail.length > 3 && !SCHOOL_EMAIL_RE.test(email) && (
              <Text style={[s.sub, { color: colors.warn }]}>{a.schoolEmailOnly}</Text>
            )}
            <Field label={a.university} value={form.university} onChangeText={set('university')} placeholder={a.universityPh} />
            <Field label={a.major} value={form.major} onChangeText={set('major')} placeholder={a.majorPh} />
            <Field label={a.languages} value={form.languages} onChangeText={set('languages')} placeholder="Korean, English" />
            <View style={{ gap: 8 }}>
              <Text style={s.label}>{a.interests}</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {INTERESTS.map((i) => (
                  <Chip key={i} label={t.interests[i]} active={form.interests.includes(i)} onPress={() => toggleInterest(i)} />
                ))}
              </View>
            </View>
            <Field label={a.area} value={form.area} onChangeText={set('area')} placeholder={a.areaPh} />
            <Field
              label={a.bio}
              value={form.bio}
              onChangeText={set('bio')}
              placeholder="Which real Korea would you show travelers? Your food, places and everyday culture."
              multiline
            />
            {error && <Text style={[s.sub, { color: colors.warn }]}>{error}</Text>}
            <Button title={a.verifyEmail} disabled={!formValid} loading={busy} onPress={() => sendCode()} />
          </>
        ) : (
          <>
            <Card style={{ gap: 10 }}>
              <Text style={s.h2}>{a.checkInbox}</Text>
              <Text style={s.body}>{a.codeSentTo(email)}</Text>
              <Text style={s.sub}>{a.spamHint}</Text>
              {!supabase && <Text style={s.sub}>{a.demoCode(DEMO_CODE)}</Text>}
            </Card>
            <Field
              label={a.code}
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              maxLength={8}
              placeholder="00000000"
              autoComplete="one-time-code"
            />
            {notice && <Text style={[s.sub, { color: colors.ok }]}>{notice}</Text>}
            {error && <Text style={[s.sub, { color: colors.warn }]}>{error}</Text>}
            <Button title={a.submit} disabled={!CODE_RE.test(code.trim())} loading={busy} onPress={verifyAndApply} />
            <Button variant="ghost" title={a.resend} disabled={busy} onPress={() => sendCode(true)} />
            <Button
              variant="ghost"
              title={a.reenter}
              disabled={busy}
              onPress={() => {
                setError(null);
                setCode('');
                setStep('form');
              }}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
