import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Dimensions, ActivityIndicator, Image, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, RAD } from '../../utils/theme';
import { api } from '../../utils/api';
import { useCart } from '../../context/CartContext';

const { width } = Dimensions.get('window');
const BANNER_W = width - 32;

const GROCERY_CATS = [
  { id: 'fruits-veggies', name: 'Fruits\n& Veggies', emoji: '🥦', color: '#10B981' },
  { id: 'dairy-eggs', name: 'Dairy\n& Eggs', emoji: '🥚', color: '#F59E0B' },
  { id: 'snacks', name: 'Snacks', emoji: '🍿', color: '#EF4444' },
  { id: 'beverages', name: 'Beverages', emoji: '🧃', color: '#3B82F6' },
  { id: 'bakery', name: 'Bakery', emoji: '🍞', color: '#D97706' },
  { id: 'cleaning', name: 'Cleaning', emoji: '🧹', color: '#8B5CF6' },
];

const SERVICE_CATS = [
  { id: 'electrician', name: 'Electrician', emoji: '⚡', color: '#F59E0B' },
  { id: 'plumber', name: 'Plumber', emoji: '🔧', color: '#3B82F6' },
  { id: 'cleaning', name: 'Cleaning', emoji: '🧹', color: '#10B981' },
  { id: 'ac-repair', name: 'AC Repair', emoji: '❄️', color: '#06B6D4' },
  { id: 'painting', name: 'Painting', emoji: '🎨', color: '#EC4899' },
  { id: 'carpentry', name: 'Carpentry', emoji: '🪚', color: '#D97706' },
];

const BANNERS = [
  { title: '10 Min\nDelivery', sub: 'Fresh groceries at your door', colors: ['#FF6B35', '#FF8C42'] as const },
  { title: 'Expert\nServices', sub: 'Verified professionals at home', colors: ['#9B59B6', '#7D3C98'] as const },
  { title: 'Free Delivery\non ₹299+', sub: 'Shop more, save more', colors: ['#1D4ED8', '#3B82F6'] as const },
];

export default function HomeScreen() {
  const router = useRouter();
  const { addItem } = useCart();
  const [mode, setMode] = useState<'grocery' | 'service'>('grocery');
  const [search, setSearch] = useState('');
  const [bannerIdx, setBannerIdx] = useState(0);
  const bannerIdxRef = useRef(0);
  const bannerRef = useRef<ScrollView>(null);
  const [featured, setFeatured] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFeatured = async () => {
    try {
      const ep = mode === 'grocery' ? '/api/products?limit=8' : '/api/services?limit=8';
      const data = await api.get(ep);
      setFeatured(data || []);
    } catch {
      setFeatured([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadFeatured();
  }, [mode]);

  useEffect(() => {
    const timer = setInterval(() => {
      const next = (bannerIdxRef.current + 1) % BANNERS.length;
      bannerIdxRef.current = next;
      setBannerIdx(next);
      bannerRef.current?.scrollTo({ x: next * BANNER_W, animated: true });
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  const cats = mode === 'grocery' ? GROCERY_CATS : SERVICE_CATS;
  const filtered = search
    ? featured.filter(i => i.name.toLowerCase().includes(search.toLowerCase()))
    : featured;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.locationRow}>
          <Ionicons name="location-sharp" size={16} color={COLORS.orange} />
          <Text style={styles.locationLabel}> Delivering to </Text>
          <Text style={styles.locationName}>Home</Text>
          <Ionicons name="chevron-down" size={13} color={COLORS.gray} />
        </View>
        <Image
          source={{ uri: 'https://customer-assets.emergentagent.com/job_4f8f74e3-2e16-4f8e-bf1f-22312af301da/artifacts/ff6wsvmz_Loom_Logo.png' }}
          style={styles.logo}
          resizeMode="contain"
        />
        <TouchableOpacity testID="notification-btn" style={styles.notifBtn}>
          <Ionicons name="notifications-outline" size={22} color={COLORS.gray} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadFeatured(); }} tintColor={COLORS.orange} />
        }
      >
        {/* Search Bar */}
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color={COLORS.darkGray} />
          <TextInput
            testID="home-search"
            style={styles.searchInput}
            placeholder={mode === 'grocery' ? 'Search groceries...' : 'Search services...'}
            placeholderTextColor={COLORS.darkGray}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity testID="clear-search" onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.darkGray} />
            </TouchableOpacity>
          )}
        </View>

        {/* Mode Toggle */}
        <View style={styles.toggleWrap}>
          <View style={styles.toggleBg}>
            <TouchableOpacity testID="grocery-tab" style={styles.toggleOpt} onPress={() => setMode('grocery')}>
              {mode === 'grocery' ? (
                <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.toggleGrad}>
                  <Text style={styles.toggleActiveText}>🛒 Groceries</Text>
                </LinearGradient>
              ) : (
                <Text style={styles.toggleInactiveText}>🛒 Groceries</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity testID="services-tab" style={styles.toggleOpt} onPress={() => setMode('service')}>
              {mode === 'service' ? (
                <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.toggleGrad}>
                  <Text style={styles.toggleActiveText}>🔧 Services</Text>
                </LinearGradient>
              ) : (
                <Text style={styles.toggleInactiveText}>🔧 Services</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Banner Carousel */}
        <ScrollView
          ref={bannerRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.bannerScroll}
          onMomentumScrollEnd={e => {
            const idx = Math.round(e.nativeEvent.contentOffset.x / BANNER_W);
            bannerIdxRef.current = idx;
            setBannerIdx(idx);
          }}
        >
          {BANNERS.map((b, i) => (
            <LinearGradient key={i} colors={b.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.banner, { width: BANNER_W }]}>
              <View>
                <Text style={styles.bannerTitle}>{b.title}</Text>
                <Text style={styles.bannerSub}>{b.sub}</Text>
              </View>
              <View style={styles.bannerBadge}>
                <Text style={styles.bannerBadgeText}>Shop now →</Text>
              </View>
            </LinearGradient>
          ))}
        </ScrollView>
        <View style={styles.dotsRow}>
          {BANNERS.map((_, i) => (
            <View key={i} style={[styles.dot, i === bannerIdx && styles.dotActive]} />
          ))}
        </View>

        {/* Categories */}
        <Text style={styles.sectionTitle}>Categories</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
          {cats.map(cat => (
            <TouchableOpacity
              key={cat.id}
              testID={`cat-${cat.id}`}
              style={styles.catCard}
              onPress={() => router.push(mode === 'grocery' ? `/grocery/${cat.id}` : `/services/${cat.id}`)}
            >
              <View style={[styles.catIcon, { backgroundColor: cat.color + '30' }]}>
                <Text style={styles.catEmoji}>{cat.emoji}</Text>
              </View>
              <Text style={styles.catName}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Featured Section */}
        <Text style={styles.sectionTitle}>
          {mode === 'grocery' ? '⚡ Popular Items' : '⭐ Top Services'}
        </Text>

        {loading ? (
          <ActivityIndicator color={COLORS.orange} size="large" style={{ marginTop: 32 }} />
        ) : mode === 'grocery' ? (
          <View style={styles.grid}>
            {filtered.map(p => (
              <TouchableOpacity
                key={p.id}
                testID={`product-card-${p.id}`}
                style={styles.productCard}
                onPress={() => router.push(`/product/${p.id}`)}
              >
                <View style={styles.productImageWrap}>
                  <Text style={styles.productEmoji}>{p.emoji}</Text>
                </View>
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={2}>{p.name}</Text>
                  <Text style={styles.productUnit}>{p.unit}</Text>
                  <View style={styles.productBottom}>
                    <Text style={styles.productPrice}>₹{p.price}</Text>
                    <TouchableOpacity
                      testID={`add-to-cart-${p.id}`}
                      style={styles.addBtn}
                      onPress={() => addItem({ id: p.id, name: p.name, price: p.price, emoji: p.emoji })}
                    >
                      <Text style={styles.addBtnText}>+ Add</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          <View style={styles.serviceList}>
            {filtered.map(s => (
              <TouchableOpacity
                key={s.id}
                testID={`service-card-${s.id}`}
                style={styles.serviceCard}
                onPress={() => router.push(`/service-detail/${s.id}`)}
              >
                <View style={styles.serviceIconWrap}>
                  <Text style={styles.serviceEmoji}>{s.emoji}</Text>
                </View>
                <View style={styles.serviceInfo}>
                  <Text style={styles.serviceName}>{s.name}</Text>
                  <Text style={styles.serviceMeta}>⭐ {s.rating}  ·  {s.duration}</Text>
                </View>
                <View style={styles.serviceRight}>
                  <Text style={styles.servicePrice}>₹{s.price}</Text>
                  <Text style={styles.serviceBookText}>Book →</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'space-between' },
  locationRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  locationLabel: { color: COLORS.gray, fontSize: 12 },
  locationName: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  logo: { width: 36, height: 36 },
  notifBtn: { padding: 6 },
  searchRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 16, backgroundColor: COLORS.surface2, borderRadius: RAD.md, paddingHorizontal: 14, height: 48, gap: 8 },
  searchInput: { flex: 1, color: COLORS.white, fontSize: 14 },
  toggleWrap: { marginHorizontal: 16, marginBottom: 20 },
  toggleBg: { flexDirection: 'row', backgroundColor: COLORS.surface2, borderRadius: RAD.pill, padding: 4 },
  toggleOpt: { flex: 1, borderRadius: RAD.pill, overflow: 'hidden' },
  toggleGrad: { paddingVertical: 10, alignItems: 'center', borderRadius: RAD.pill },
  toggleActiveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  toggleInactiveText: { color: COLORS.gray, fontSize: 14, paddingVertical: 10, textAlign: 'center' },
  bannerScroll: { marginHorizontal: 16, marginBottom: 8 },
  banner: { borderRadius: RAD.lg, padding: 20, height: 130, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '900', lineHeight: 28 },
  bannerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 4 },
  bannerBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: RAD.pill },
  bannerBadgeText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', marginBottom: 24, gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.surface2 },
  dotActive: { width: 20, backgroundColor: COLORS.orange },
  sectionTitle: { color: COLORS.white, fontSize: 18, fontWeight: '700', marginHorizontal: 16, marginBottom: 14 },
  catScroll: { paddingHorizontal: 16, gap: 14, paddingBottom: 4, marginBottom: 24 },
  catCard: { alignItems: 'center', width: 70 },
  catIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  catEmoji: { fontSize: 26 },
  catName: { color: COLORS.gray, fontSize: 11, textAlign: 'center', lineHeight: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12, gap: 10 },
  productCard: { width: (width - 44) / 2, backgroundColor: COLORS.surface, borderRadius: RAD.lg, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border },
  productImageWrap: { height: 100, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surface2 },
  productEmoji: { fontSize: 48 },
  productInfo: { padding: 10 },
  productName: { color: COLORS.white, fontSize: 13, fontWeight: '600', marginBottom: 3, lineHeight: 18 },
  productUnit: { color: COLORS.gray, fontSize: 11, marginBottom: 8 },
  productBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  productPrice: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
  addBtn: { backgroundColor: COLORS.orange, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5 },
  addBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  serviceList: { paddingHorizontal: 16, gap: 10 },
  serviceCard: { backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 14, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, marginBottom: 6 },
  serviceIconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#FF6B3520', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  serviceEmoji: { fontSize: 24 },
  serviceInfo: { flex: 1 },
  serviceName: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
  serviceMeta: { color: COLORS.gray, fontSize: 12, marginTop: 3 },
  serviceRight: { alignItems: 'flex-end' },
  servicePrice: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
  serviceBookText: { color: COLORS.orange, fontSize: 12, fontWeight: '600', marginTop: 4 },
});
