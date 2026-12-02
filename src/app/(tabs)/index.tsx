import { Link } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Card, Chip, colors, s, VerifiedBadge } from '../../components/ui';
import { useStore } from '../../lib/store';
import type { Interest } from '../../lib/types';

const FILTERS: Interest[] = ['Nightlife', 'Local food', 'History', 'Cafés', 'K-culture', 'Countryside', 'Hiking', 'Shopping'];

export default function Explore() {
  const { guides, demo } = useStore();
  const [filter, setFilter] = useState<Interest | null>(null);

  const list = useMemo(
    () => (filter ? guides.filter((g) => g.interests.includes(filter)) : guides),
    [guides, filter],
  );

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <FlatList
        data={list}
        keyExtractor={(g) => g.id}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: colors.primary, letterSpacing: -0.3 }}>
                Eodiga <Text style={{ fontSize: 14, fontWeight: '600', color: colors.sub }}>어디가</Text>
              </Text>
              {demo && <Text style={[s.sub, { color: colors.primary }]}>Demo mode · sample data</Text>}
            </View>
            <Text style={s.h1}>Find a local friend{'\n'}in Korea 🇰🇷</Text>
            <Text style={[s.body, { color: colors.sub }]}>
              Not a tour guide — a verified Korean student who shows you the places they actually go.
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Chip label="All" active={!filter} onPress={() => setFilter(null)} />
              {FILTERS.map((f) => (
                <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(filter === f ? null : f)} />
              ))}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={<Text style={[s.sub, { textAlign: 'center', marginTop: 40 }]}>No buddies for this vibe yet.</Text>}
        renderItem={({ item: g }) => (
          <Link href={{ pathname: '/guide/[id]', params: { id: g.id } }} asChild>
            <Pressable>
              <Card style={{ flexDirection: 'row', gap: 14 }}>
                <Avatar name={g.name} color={g.avatarColor} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={s.h2}>
                      {g.age ? `${g.name}, ${g.age}` : g.name}
                    </Text>
                    <Text style={s.sub}>{g.rating == null ? '✨ New' : `★ ${g.rating.toFixed(1)} · ${g.hangouts}`}</Text>
                  </View>
                  <Text style={s.sub}>
                    {g.major} · {g.area}
                  </Text>
                  <VerifiedBadge verified={g.verified} />
                  <Text style={[s.sub, { color: colors.text }]} numberOfLines={1}>
                    🗣 {g.languages.join(' · ')}
                  </Text>
                  {g.interests.length > 0 && (
                    <Text style={s.sub} numberOfLines={1}>
                      {g.interests.join(' · ')}
                    </Text>
                  )}
                </View>
              </Card>
            </Pressable>
          </Link>
        )}
        ListFooterComponent={
          <Link href="/apply" asChild>
            <Pressable style={{ paddingVertical: 20 }}>
              <Text style={[s.sub, { textAlign: 'center' }]}>
                Korean student? <Text style={{ color: colors.primary, fontWeight: '700' }}>Become an Eodiga buddy →</Text>
              </Text>
            </Pressable>
          </Link>
        }
      />
    </SafeAreaView>
  );
}
