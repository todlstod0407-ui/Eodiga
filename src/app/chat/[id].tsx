import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, s } from '../../components/ui';
import { useStore } from '../../lib/store';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { guides, messages, sendMessage, activePass } = useStore();
  const guide = guides.find((g) => g.id === id);
  const thread = messages.filter((m) => m.threadId === id);
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setText('');
    await sendMessage(id, body);
  };

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['bottom']}>
      <Stack.Screen options={{ title: guide?.name ?? 'Chat' }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        {!activePass && (
          <Pressable
            onPress={() => router.push({ pathname: '/checkout', params: { guideId: id } })}
            style={{ backgroundColor: colors.primarySoft, padding: 12 }}
          >
            <Text style={[s.sub, { color: colors.text }]}>
              🔒 For your safety, phone numbers & social handles are hidden until you have a pass.{' '}
              <Text style={{ color: colors.primary, fontWeight: '700' }}>Get a pass →</Text>
            </Text>
          </Pressable>
        )}
        <FlatList
          ref={listRef}
          data={thread}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 8, flexGrow: 1 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <Text style={[s.sub, { textAlign: 'center', marginTop: 40 }]}>
              Say hi to {guide?.name} — tell them what you want to see and eat!
            </Text>
          }
          renderItem={({ item: m }) => {
            const mine = m.from === 'me';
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
                    {m.blocked ? 'Message not sent — it looks like contact info.' : m.text}
                  </Text>
                </View>
                {m.blocked && (
                  <Text style={[s.sub, { marginTop: 4, fontSize: 12 }]}>Contact sharing unlocks with a pass.</Text>
                )}
              </View>
            );
          }}
        />
        <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.card }}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Message"
            placeholderTextColor="#A3A3A8"
            style={{ flex: 1, backgroundColor: colors.bg, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15 }}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <Pressable
            onPress={send}
            accessibilityRole="button"
            accessibilityLabel="Send"
            style={{ backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center' }}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>Send</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
