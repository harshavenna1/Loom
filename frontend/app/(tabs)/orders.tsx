import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RAD } from '../../utils/theme';
import { LinearGradient } from 'expo-linear-gradient';

const ORDER_STATUS_LABELS: Record<string, { label: string; color: string; emoji: string }> = {
  pending: { label: 'Order Received', color: COLORS.yellow, emoji: '⏳' },
  confirmed: { label: 'Confirmed', color: COLORS.blue, emoji: '✅' },
  preparing: { label: 'Preparing', color: '#F97316', emoji: '🍱' },
  assigned: { label: 'Partner Assigned', color: '#8B5CF6', emoji: '🛵' },
  out_for_delivery: { label: 'Out for Delivery', color: COLORS.orange, emoji: '📦' },
  delivered: { label: 'Delivered', color: COLORS.green, emoji: '🎉' },
};

const BOOKING_STATUS_LABELS: Record<string, { label: string; color: string; emoji: string }> = {
  pending: { label: 'Booking Received', color: COLORS.yellow, emoji: '⏳' },
  confirmed: { label: 'Professional Assigned', color: COLORS.blue, emoji: '✅' },
  en_route: { label: 'On the Way', color: '#8B5CF6', emoji: '🚗' },
  in_progress: { label: 'In Progress', color: COLORS.orange, emoji: '🔧' },
  completed: { label: 'Completed', color: COLORS.green, emoji: '🎉' },
};

export default function OrdersScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<'orders' | 'bookings'>('orders');
  const [orders, setOrders] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const ordersData = await AsyncStorage.getItem('@loom_orders');
      const bookingsData = await AsyncStorage.getItem('@loom_bookings');
      const parsedOrders = ordersData ? JSON.parse(ordersData) : [];
      const parsedBookings = bookingsData ? JSON.parse(bookingsData) : [];
      setOrders(parsedOrders.reverse());
      setBookings(parsedBookings.reverse());
    } catch {
      setOrders([]);
      setBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadData(); }, []));

  const currentList = tab === 'orders' ? orders : bookings;
  const statusMap = tab === 'orders' ? ORDER_STATUS_LABELS : BOOKING_STATUS_LABELS;

  const EmptyState = () => (
    <View style={styles.emptyWrap}>
      <Text style={styles.emptyEmoji}>{tab === 'orders' ? '📦' : '🛠️'}</Text>
      <Text style={styles.emptyTitle}>No {tab === 'orders' ? 'orders' : 'bookings'} yet</Text>
      <Text style={styles.emptySub}>{tab === 'orders' ? 'Order some groceries!' : 'Book a home service!'}</Text>
      <TouchableOpacity testID="go-shop-btn" onPress={() => router.push('/(tabs)/home')}>
        <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.shopBtn}>
          <Text style={styles.shopBtnText}>{tab === 'orders' ? 'Shop Now' : 'Book a Service'}</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text style={styles.title}>My Activity</Text>

      {/* Tab Toggle */}
      <View style={styles.tabRow}>
        <TouchableOpacity testID="orders-tab" style={[styles.tabBtn, tab === 'orders' && styles.tabBtnActive]} onPress={() => setTab('orders')}>
          <Text style={[styles.tabText, tab === 'orders' && styles.tabTextActive]}>📦 Orders ({orders.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="bookings-tab" style={[styles.tabBtn, tab === 'bookings' && styles.tabBtnActive]} onPress={() => setTab('bookings')}>
          <Text style={[styles.tabText, tab === 'bookings' && styles.tabTextActive]}>🛠️ Bookings ({bookings.length})</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.orange} size="large" style={{ marginTop: 60 }} />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} tintColor={COLORS.orange} />}
        >
          {currentList.length === 0 ? <EmptyState /> : currentList.map(item => {
            const statusInfo = statusMap[item.status] || { label: item.status, color: COLORS.gray, emoji: '•' };
            const trackId = tab === 'orders' ? `o_${item.id}` : `b_${item.id}`;
            return (
              <TouchableOpacity
                key={item.id}
                testID={`${tab}-item-${item.id}`}
                style={styles.card}
                onPress={() => router.push(`/track/${trackId}`)}
              >
                <View style={styles.cardTop}>
                  <View>
                    <Text style={styles.cardId}>#{item.id?.slice(-6).toUpperCase()}</Text>
                    <Text style={styles.cardDate}>{new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + '20' }]}>
                    <Text style={[styles.statusText, { color: statusInfo.color }]}>{statusInfo.emoji} {statusInfo.label}</Text>
                  </View>
                </View>

                {tab === 'orders' ? (
                  <View style={styles.cardMid}>
                    <Text style={styles.itemsText}>{item.items?.length || 0} item{item.items?.length !== 1 ? 's' : ''}</Text>
                    <Text style={styles.totalText}>₹{item.total}</Text>
                  </View>
                ) : (
                  <View style={styles.cardMid}>
                    <Text style={styles.serviceNameText}>{item.service_emoji} {item.service_name}</Text>
                    <Text style={styles.totalText}>₹{item.price}</Text>
                  </View>
                )}

                <View style={styles.cardBottom}>
                  <Text style={styles.trackLink}>View Details →</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  title: { color: COLORS.white, fontSize: 22, fontWeight: '800', marginHorizontal: 16, marginVertical: 16 },
  tabRow: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 16, backgroundColor: COLORS.surface2, borderRadius: RAD.pill, padding: 4 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: RAD.pill, alignItems: 'center' },
  tabBtnActive: { backgroundColor: COLORS.surface },
  tabText: { color: COLORS.gray, fontSize: 13, fontWeight: '500' },
  tabTextActive: { color: COLORS.white, fontWeight: '700' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { color: COLORS.white, fontSize: 20, fontWeight: '700', marginBottom: 8 },
  emptySub: { color: COLORS.gray, fontSize: 14, marginBottom: 28 },
  shopBtn: { borderRadius: RAD.pill, paddingHorizontal: 28, paddingVertical: 14 },
  shopBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  card: { backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  cardId: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  cardDate: { color: COLORS.gray, fontSize: 12, marginTop: 3 },
  statusBadge: { borderRadius: RAD.pill, paddingHorizontal: 10, paddingVertical: 5 },
  statusText: { fontSize: 12, fontWeight: '600' },
  cardMid: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  itemsText: { color: COLORS.gray, fontSize: 13 },
  serviceNameText: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
  totalText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  cardBottom: { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10 },
  trackLink: { color: COLORS.orange, fontSize: 13, fontWeight: '600' },
});
