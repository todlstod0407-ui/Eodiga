import { Link } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Avatar, Card, s } from '../../components/ui';
import { useStore } from '../../lib/store';

export default function Chats() {
  const { guides, messages } = useStore();
  const threads = guides
    .map((g) => ({ guide: g, last: messages.filter((m) => m.threadId === g.id).at(-1) }))
    .filter((t) => t.last)
    .sort((a, b) => b.last!.createdAt - a.last!.createdAt);

  return (
    <FlatList
      data={threads}
      keyExtractor={(t) => t.guide.id}
      contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
      ListEmptyComponent={
        <Text style={[s.sub, { textAlign: 'center', marginTop: 60 }]}>No chats yet. Find a buddy in Explore.</Text>
      }
      renderItem={({ item: { guide, last } }) => (
        <Link href={{ pathname: '/chat/[id]', params: { id: guide.id } }} asChild>
          <Pressable>
            <Card style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <Avatar name={guide.name} color={guide.avatarColor} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={s.h2}>{guide.name}</Text>
                <Text style={s.sub} numberOfLines={1}>
                  {last!.blocked ? 'Message not sent' : last!.text}
                </Text>
              </View>
            </Card>
          </Pressable>
        </Link>
      )}
    />
  );
}
