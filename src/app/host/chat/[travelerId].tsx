import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, s } from '../../../components/ui';
import { formatTime, shortTravelerId, useGuideMessages, useTravelerHasPass } from '../../../lib/guideMode';
import { usePrefs } from '../../../lib/prefs';

export default function GuideChat() {
  const { travelerId, guideId } = useLocalSearchParams<{ travelerId: string; guideId: string }>();
  const { messages, reply } = useGuideMessages(guideId);
  const thread = messages.filter((m) => m.travelerId === travelerId);
  // re-check the traveler's pass whenever a new message arrives in this thread
  const hasPass = useTravelerHasPass(travelerId, thread.length);
  const { t, locale } = usePrefs();
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setText('');
    setError(null);
    try {
      await reply(travelerId, body, hasPass);
    } catch (e: any) {
      setText(body);
      setError(t.host.sendFailed(e?.message ?? String(e)));
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
      <Stack.Screen options={{ title: t.host.traveler(shortTravelerId(travelerId)) }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <View style={{ backgroundColor: hasPass ? colors.okSoft : colors.primarySoft, padding: 12 }}>
          <Text style={[s.sub, { color: colors.text }]}>
            {hasPass
              ? t.host.passYes
              : t.host.passNo}
          </Text>
        </View>
        <FlatList
          ref={listRef}
          data={thread}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item: m }) => {
            const mine = m.from === 'guide';
            return (
              <View style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
                <View
                  style={{
                    maxWidth: '80%',
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    borderRadius: 18,
                    backgroundColor: m.blocked ? '#F1F0EC' : mine ? colors.primary : colors.card,
                    borderWidth: mine ? 0 : 1,
                    borderColor: colors.line,
                  }}
                >
                  <Text style={{ fontSize: 15, color: m.blocked ? colors.sub : mine ? '#fff' : colors.text }}>
                    {m.blocked ? t.host.blocked : m.text}
                  </Text>
                </View>
                <Text style={[s.sub, { fontSize: 11, marginTop: 2 }]}>
                  {m.blocked ? t.host.blockedHint : formatTime(m.createdAt, locale)}
                </Text>
              </View>
            );
          }}
        />
        {error && <Text style={[s.sub, { color: colors.warn, paddingHorizontal: 12 }]}>{error}</Text>}
        <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.card }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t.host.placeholder}
            placeholderTextColor="#A3A3A8"
            style={{ flex: 1, backgroundColor: colors.bg, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15 }}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <Pressable
            onPress={send}
            accessibilityRole="button"
            accessibilityLabel={t.host.send}
            style={{ backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center' }}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>{t.host.send}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
