import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, s } from '../../../components/ui';
import { formatTime, travelerLabel, useGuideMessages, useTravelerHasPass } from '../../../lib/guideMode';

export default function GuideChat() {
  const { travelerId, guideId } = useLocalSearchParams<{ travelerId: string; guideId: string }>();
  const { messages, reply } = useGuideMessages(guideId);
  const thread = messages.filter((m) => m.travelerId === travelerId);
  // re-check the traveler's pass whenever a new message arrives in this thread
  const hasPass = useTravelerHasPass(travelerId, thread.length);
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
      setError(`전송 실패: ${e?.message ?? String(e)}`);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
      <Stack.Screen options={{ title: travelerLabel(travelerId) }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <View style={{ backgroundColor: hasPass ? colors.okSoft : colors.primarySoft, padding: 12 }}>
          <Text style={[s.sub, { color: colors.text }]}>
            {hasPass
              ? '✅ 이 여행자는 패스가 있어요. 연락처를 주고받아도 돼요.'
              : '🔒 여행자가 패스를 구매하기 전에는 전화번호·카톡·인스타 등 연락처가 전송되지 않아요.'}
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
                    {m.blocked ? '전송되지 않음 — 연락처가 포함된 메시지예요.' : m.text}
                  </Text>
                </View>
                <Text style={[s.sub, { fontSize: 11, marginTop: 2 }]}>
                  {m.blocked ? '패스 구매 후 연락처를 공유할 수 있어요.' : formatTime(m.createdAt)}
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
            placeholder="답장 쓰기"
            placeholderTextColor="#A3A3A8"
            style={{ flex: 1, backgroundColor: colors.bg, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15 }}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <Pressable
            onPress={send}
            accessibilityRole="button"
            accessibilityLabel="보내기"
            style={{ backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center' }}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>보내기</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
