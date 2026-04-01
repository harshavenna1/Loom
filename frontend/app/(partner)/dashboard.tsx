import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../utils/api';
import { COLORS, RAD } from '../../utils/theme';

const EARNING_PER_DELIVERY = 50;

export default function PartnerDashboard() {
  const router = useRouter();
  const [partnerName, setPartnerName] = useState('');
  const [partnerId, setPartnerId] = useState('');
  const [activeOrder, setActiveOrder] = useState<any>(null);
  const [availableOrders, setAvailableOrders] = useState<any[]>([]);
  const [stats, setStats] = useState({ today_deliveries: 0, today_earnings: 0, total_deliveries: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [pId, pName] = await Promise.all([
        AsyncStorage.getItem('@loom_partner_id'),
        AsyncStorage.getItem('@loom_partner_name'),
      ]);
      if (!pId) { router.replace('/partner-login'); return; }
      setPartnerId(pId);
      setPartnerName(pName || 'Partner');

      const [activeData, availableData, statsData] = await Promise.all([
        api.get(`/api/orders?partner_id=${pId}&status=assigned,out_for_delivery&limit=1`),
        api.get('/api/orders?status=pending,confirmed,preparing&no_partner=true&limit=20'),
        api.get(`/api/partner/stats/${pId}`),
      ]);

      setActiveOrder(activeData?.[0] || null);
      setAvailableOrders(availableData || []);
      setStats(statsData || { today_deliveries: 0, today_earnings: 0, total_deliveries: 0 });
    } catch (e) {
      console.log('Error loading partner data:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadData(); }, []));

  const handleAccept = async (order: any) => {
    setActionLoading(order.id);
    try {
      await api.patch(`/api/orders/${order.id}/accept`, { partner_id: partnerId, partner_name: partnerName });
      Alert.alert('Order Accepted! 🎉', `Pick up from customer. Earn ₹${EARNING_PER_DELIVERY}`);
      loadData();
    } catch (e: any) {
      Alert.alert('Could Not Accept', e.message || 'This order may already be taken. Try another.');
      loadData();
    } finally {
      setActionLoading(null);
    }
  };

  const handleStatusUpdate = async (orderId: string, newStatus: string, label: string) => {
    setActionLoading(orderId);
    try {
      await api.patch(`/api/orders/${orderId}/status`, { status: newStatus });
      if (newStatus === 'delivered') {
        Alert.alert('Delivery Complete! 🎉', `You earned ₹${EARNING_PER_DELIVERY}. Great job!`);
      }
      loadData();
    } catch {
      Alert.alert('Error', 'Could not update status. Try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleLogout = () => {
    Alert.alert('Go Offline', 'Switch back to Customer mode?', [
      { text: 'Cancel' },
      { text: 'Switch', onPress: () => router.replace('/(tabs)/home') },
    ]);
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ActivityIndicator color={COLORS.orange} size="large" style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <View>
          <Text style={styles.greeting}>{greeting()}, {partnerName.split(' ')[0]} 👋</Text>
          <View style={styles.onlineBadge}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>Online · Ready to deliver</Text>
          </View>
        </View>
        <TouchableOpacity testID="go-offline-btn" onPress={handleLogout} style={styles.offlineBtn}>
          <Ionicons name="person-outline" size={16} color="#fff" />
          <Text style={styles.offlineBtnText}>Customer</Text>
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} tintColor={COLORS.orange} />}
      >
        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{stats.today_deliveries}</Text>
            <Text style={styles.statLabel}>Today's Drops</Text>
          </View>
          <View style={[styles.statCard, styles.statDivider]}>
            <Text style={styles.statNum}>₹{stats.today_earnings}</Text>
            <Text style={styles.statLabel}>Today's Earnings</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{stats.total_deliveries}</Text>
            <Text style={styles.statLabel}>Total Drops</Text>
          </View>
        </View>

        {/* Active Delivery */}
        {activeOrder && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🚚 Active Delivery</Text>
            <LinearGradient colors={['#FF6B3518', '#9B59B618']} style={styles.activeCard}>
              <View style={styles.activeHeader}>
                <View>
                  <Text style={styles.activeOrderId}>Order #{activeOrder.id?.slice(-6).toUpperCase()}</Text>
                  <Text style={styles.activeStatus}>
                    {activeOrder.status === 'assigned' ? '⏳ Ready for Pickup' : '🚗 Out for Delivery'}
                  </Text>
                </View>
                <View style={styles.earningBadge}>
                  <Text style={styles.earningText}>+₹{EARNING_PER_DELIVERY}</Text>
                </View>
              </View>

              <View style={styles.customerInfo}>
                <Ionicons name="person" size={14} color={COLORS.gray} />
                <Text style={styles.customerText}>{activeOrder.user_name} · {activeOrder.user_phone}</Text>
              </View>
              <View style={styles.addressRow}>
                <Ionicons name="location-sharp" size={14} color={COLORS.orange} />
                <Text style={styles.addressText}>{activeOrder.address}</Text>
              </View>

              <View style={styles.itemsRow}>
                <Text style={styles.itemsText}>
                  {activeOrder.items?.map((i: any) => `${i.emoji} ${i.name} ×${i.quantity}`).join('  ')}
                </Text>
              </View>

              <View style={styles.actionBtns}>
                {activeOrder.status === 'assigned' && (
                  <TouchableOpacity
                    testID="start-delivery-btn"
                    style={styles.startBtn}
                    onPress={() => handleStatusUpdate(activeOrder.id, 'out_for_delivery', 'Start Delivery')}
                    disabled={actionLoading === activeOrder.id}
                  >
                    {actionLoading === activeOrder.id
                      ? <ActivityIndicator color="#fff" size="small" />
                      : <><Ionicons name="bicycle" size={16} color="#fff" /><Text style={styles.startBtnText}>Start Delivery</Text></>
                    }
                  </TouchableOpacity>
                )}
                {activeOrder.status === 'out_for_delivery' && (
                  <TouchableOpacity
                    testID="mark-delivered-btn"
                    onPress={() => handleStatusUpdate(activeOrder.id, 'delivered', 'Mark Delivered')}
                    disabled={actionLoading === activeOrder.id}
                  >
                    <LinearGradient colors={['#10B981', '#059669']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.deliveredBtn}>
                      {actionLoading === activeOrder.id
                        ? <ActivityIndicator color="#fff" size="small" />
                        : <><Ionicons name="checkmark-circle" size={18} color="#fff" /><Text style={styles.deliveredBtnText}>Mark as Delivered</Text></>
                      }
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            </LinearGradient>
          </View>
        )}

        {/* Available Orders */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📦 Available Orders ({availableOrders.length})</Text>
            <TouchableOpacity testID="refresh-orders-btn" onPress={loadData}>
              <Ionicons name="refresh" size={18} color={COLORS.orange} />
            </TouchableOpacity>
          </View>

          {availableOrders.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyEmoji}>🎉</Text>
              <Text style={styles.emptyText}>No orders right now</Text>
              <Text style={styles.emptySub}>Pull down to refresh · New orders appear here</Text>
            </View>
          ) : (
            availableOrders.map(order => (
              <View key={order.id} style={styles.orderCard} testID={`available-order-${order.id}`}>
                <View style={styles.orderTop}>
                  <Text style={styles.orderId}>Order #{order.id?.slice(-6).toUpperCase()}</Text>
                  <Text style={styles.orderAmount}>₹{order.total}</Text>
                </View>
                <View style={styles.orderCustomer}>
                  <Ionicons name="person-outline" size={13} color={COLORS.gray} />
                  <Text style={styles.orderCustomerText}>{order.user_name}</Text>
                </View>
                <View style={styles.orderAddress}>
                  <Ionicons name="location-outline" size={13} color={COLORS.orange} />
                  <Text style={styles.orderAddressText} numberOfLines={1}>{order.address}</Text>
                </View>
                <View style={styles.orderItems}>
                  <Text style={styles.orderItemsText} numberOfLines={1}>
                    {order.items?.slice(0, 3).map((i: any) => `${i.emoji} ${i.name}`).join('  ')}
                    {order.items?.length > 3 ? ` +${order.items.length - 3} more` : ''}
                  </Text>
                </View>
                <View style={styles.orderFooter}>
                  <View style={styles.earningTag}>
                    <Text style={styles.earningTagText}>Earn ₹{EARNING_PER_DELIVERY}</Text>
                  </View>
                  <TouchableOpacity
                    testID={`accept-order-${order.id}`}
                    onPress={() => handleAccept(order)}
                    disabled={!!actionLoading}
                  >
                    <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.acceptBtn}>
                      {actionLoading === order.id
                        ? <ActivityIndicator color="#fff" size="small" />
                        : <Text style={styles.acceptBtnText}>Accept Order</Text>
                      }
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greeting: { color: '#fff', fontSize: 18, fontWeight: '800' },
  onlineBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' },
  onlineText: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  offlineBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: RAD.pill, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
  offlineBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  statsRow: { flexDirection: 'row', backgroundColor: COLORS.surface, marginHorizontal: 16, marginTop: 16, borderRadius: RAD.lg, borderWidth: 1, borderColor: COLORS.border },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  statDivider: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: COLORS.border },
  statNum: { color: COLORS.white, fontSize: 20, fontWeight: '800' },
  statLabel: { color: COLORS.gray, fontSize: 11, marginTop: 3, textAlign: 'center' },
  section: { paddingHorizontal: 16, marginTop: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { color: COLORS.white, fontSize: 17, fontWeight: '700', marginBottom: 12 },
  activeCard: { borderRadius: RAD.xl, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  activeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  activeOrderId: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  activeStatus: { color: COLORS.gray, fontSize: 13, marginTop: 3 },
  earningBadge: { backgroundColor: '#10B98120', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RAD.pill },
  earningText: { color: COLORS.green, fontSize: 15, fontWeight: '800' },
  customerInfo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  customerText: { color: COLORS.gray, fontSize: 13 },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 10 },
  addressText: { color: COLORS.white, fontSize: 13, flex: 1, lineHeight: 19 },
  itemsRow: { backgroundColor: COLORS.surface2, borderRadius: RAD.md, padding: 10, marginBottom: 14 },
  itemsText: { color: COLORS.gray, fontSize: 12 },
  actionBtns: { gap: 10 },
  startBtn: { backgroundColor: COLORS.orange, borderRadius: RAD.pill, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  startBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  deliveredBtn: { borderRadius: RAD.pill, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  deliveredBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  emptyWrap: { alignItems: 'center', paddingVertical: 48 },
  emptyEmoji: { fontSize: 52, marginBottom: 12 },
  emptyText: { color: COLORS.white, fontSize: 18, fontWeight: '700', marginBottom: 6 },
  emptySub: { color: COLORS.gray, fontSize: 13, textAlign: 'center' },
  orderCard: { backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  orderId: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  orderAmount: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  orderCustomer: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 5 },
  orderCustomerText: { color: COLORS.gray, fontSize: 13 },
  orderAddress: { flexDirection: 'row', alignItems: 'flex-start', gap: 5, marginBottom: 8 },
  orderAddressText: { color: COLORS.white, fontSize: 13, flex: 1 },
  orderItems: { backgroundColor: COLORS.surface2, borderRadius: RAD.sm, paddingHorizontal: 10, paddingVertical: 8, marginBottom: 12 },
  orderItemsText: { color: COLORS.gray, fontSize: 12 },
  orderFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  earningTag: { backgroundColor: '#10B98115', paddingHorizontal: 10, paddingVertical: 5, borderRadius: RAD.pill },
  earningTagText: { color: COLORS.green, fontSize: 13, fontWeight: '700' },
  acceptBtn: { borderRadius: RAD.pill, paddingHorizontal: 20, paddingVertical: 11 },
  acceptBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
