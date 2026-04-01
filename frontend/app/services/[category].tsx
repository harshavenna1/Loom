import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, RAD } from '../../utils/theme';
import { api } from '../../utils/api';

const CAT_INFO: Record<string, { name: string; emoji: string; color: string; desc: string }> = {
  'electrician': { name: 'Electrician', emoji: '⚡', color: '#F59E0B', desc: 'Certified electricians for all your wiring needs' },
  'plumber': { name: 'Plumber', emoji: '🔧', color: '#3B82F6', desc: 'Expert plumbers for leaks, drains & more' },
  'cleaning': { name: 'Cleaning', emoji: '🧹', color: '#10B981', desc: 'Professional home cleaning services' },
  'ac-repair': { name: 'AC Repair', emoji: '❄️', color: '#06B6D4', desc: 'AC servicing, repair & installation experts' },
  'painting': { name: 'Painting', emoji: '🎨', color: '#EC4899', desc: 'Interior and exterior painting professionals' },
  'carpentry': { name: 'Carpentry', emoji: '🪚', color: '#D97706', desc: 'Furniture repair and carpentry experts' },
};

export default function ServiceCategoryScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const router = useRouter();
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const catInfo = CAT_INFO[category] || { name: category, emoji: '🔧', color: COLORS.orange, desc: '' };

  useEffect(() => {
    api.get(`/api/services?category=${category}&limit=20`)
      .then(data => setServices(data || []))
      .catch(() => setServices([]))
      .finally(() => setLoading(false));
  }, [category]);

  const filtered = search
    ? services.filter(s => s.name.toLowerCase().includes(search.toLowerCase()))
    : services;

  const renderService = ({ item: s }: { item: any }) => (
    <TouchableOpacity
      testID={`service-${s.id}`}
      style={styles.card}
      onPress={() => router.push(`/service-detail/${s.id}`)}
    >
      <View style={[styles.iconWrap, { backgroundColor: catInfo.color + '25' }]}>
        <Text style={styles.emoji}>{s.emoji}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{s.name}</Text>
        <Text style={styles.rating}>⭐ {s.rating}  ·  {s.duration}</Text>
        <Text style={styles.desc} numberOfLines={2}>{s.description}</Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.price}>₹{s.price}</Text>
        <View style={styles.bookBadge}>
          <Text style={styles.bookText}>Book</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.white} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.titleEmoji}>{catInfo.emoji}</Text>
          <Text style={styles.titleText}>{catInfo.name}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Category banner */}
      <View style={[styles.catBanner, { backgroundColor: catInfo.color + '15', borderColor: catInfo.color + '40' }]}>
        <Text style={[styles.catBannerEmoji]}>{catInfo.emoji}</Text>
        <View>
          <Text style={styles.catBannerTitle}>{catInfo.name} Services</Text>
          <Text style={styles.catBannerDesc}>{catInfo.desc}</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <Ionicons name="search" size={16} color={COLORS.darkGray} />
        <TextInput
          testID="service-search"
          style={styles.searchInput}
          placeholder={`Search ${catInfo.name} services...`}
          placeholderTextColor={COLORS.darkGray}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.orange} size="large" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderService}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No services found</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  titleEmoji: { fontSize: 22 },
  titleText: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  catBanner: { marginHorizontal: 16, borderRadius: RAD.lg, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14, borderWidth: 1 },
  catBannerEmoji: { fontSize: 40 },
  catBannerTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  catBannerDesc: { color: COLORS.gray, fontSize: 12, marginTop: 3 },
  searchRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 14, backgroundColor: COLORS.surface2, borderRadius: RAD.md, paddingHorizontal: 14, height: 46, gap: 8 },
  searchInput: { flex: 1, color: COLORS.white, fontSize: 14 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  iconWrap: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  emoji: { fontSize: 28 },
  info: { flex: 1, marginRight: 8 },
  name: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
  rating: { color: COLORS.yellow, fontSize: 12, marginTop: 3 },
  desc: { color: COLORS.gray, fontSize: 11, marginTop: 4, lineHeight: 16 },
  right: { alignItems: 'flex-end', gap: 8 },
  price: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  bookBadge: { backgroundColor: COLORS.orange, borderRadius: RAD.sm, paddingHorizontal: 14, paddingVertical: 6 },
  bookText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: COLORS.gray, fontSize: 16 },
});
