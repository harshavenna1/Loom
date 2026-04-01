import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../utils/api';
import { COLORS, RAD } from '../../utils/theme';

const EARNING_PER_DELIVERY = 50;

export default function PartnerEarningsScreen() {
  const [stats, setStats] = useState<any>(null);
  const [recentDeliveries, setRecentDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [partnerName, setPartnerName] = useState('');

  const loadData = async () => {
    try {
      const partnerId = await AsyncStorage.getItem('@loom_partner_id');
      const pName = await AsyncStorage.getItem('@loom_partner_name');
      setPartnerName(pName || 'Partner');
      if (!partnerId) return;

      const [statsData, deliveries] = await Promise.all([
        api.get(`/api/partner/stats/${partnerId}`),
        api.get(`/api/orders?partner_id=${partnerId}&status=delivered&limit=10`),
      ]);
      setStats(statsData);
      setRecentDeliveries(deliveries || []);
    } catch {
      setStats(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadData(); }, []));

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ActivityIndicator color={COLORS.orange} size="large" style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  const totalEarnings = (stats?.total_deliveries || 0) * EARNING_PER_DELIVERY;
  const todayEarnings = (stats?.today_deliveries || 0) * EARNING_PER_DELIVERY;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadData(); }} tintColor={COLORS.orange} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>My Earnings</Text>
          <Text style={styles.subtitle}>{partnerName}</Text>
        </View>

        {/* Total Earnings Hero */}
        <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.heroCard}>
          <Text style={styles.heroLabel}>Total Earnings</Text>
          <Text style={styles.heroAmount}>₹{totalEarnings.toLocaleString('en-IN')}</Text>
          <Text style={styles.heroSub}>from {stats?.total_deliveries || 0} deliveries</Text>
          <View style={styles.heroRateRow}>
            <Ionicons name="bicycle" size={14} color="rgba(255,255,255,0.8)" />
            <Text style={styles.heroRate}>₹{EARNING_PER_DELIVERY} per delivery</Text>
          </View>
        </LinearGradient>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconWrap}>
              <Ionicons name="today" size={20} color={COLORS.orange} />
            </View>
            <Text style={styles.statAmount}>₹{todayEarnings}</Text>
            <Text style={styles.statLabel}>Today</Text>
            <Text style={styles.statCount}>{stats?.today_deliveries || 0} drops</Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statIconWrap}>
              <Ionicons name="checkmark-done-circle" size={20} color={COLORS.green} />
            </View>
            <Text style={styles.statAmount}>{stats?.total_deliveries || 0}</Text>
            <Text style={styles.statLabel}>Total Drops</Text>
            <Text style={styles.statCount}>All time</Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statIconWrap}>
              <Ionicons name="flash" size={20} color={COLORS.yellow} />
            </View>
            <Text style={styles.statAmount}>{stats?.active_orders || 0}</Text>
            <Text style={styles.statLabel}>Active</Text>
            <Text style={styles.statCount}>Right now</Text>
          </View>
        </View>

        {/* Payout Info */}
        <View style={styles.payoutCard}>
          <View style={styles.payoutRow}>
            <Ionicons name="information-circle" size={18} color={COLORS.orange} />
            <Text style={styles.payoutTitle}>How payouts work</Text>
          </View>
          <View style={styles.payoutItem}>
            <View style={styles.payoutDot} />
            <Text style={styles.payoutText}>Earn ₹{EARNING_PER_DELIVERY} for every successful delivery</Text>
          </View>
          <View style={styles.payoutItem}>
            <View style={styles.payoutDot} />
            <Text style={styles.payoutText}>Payouts processed every Monday to your UPI</Text>
          </View>
          <View style={styles.payoutItem}>
            <View style={styles.payoutDot} />
            <Text style={styles.payoutText}>Bonus ₹200 for completing 20+ deliveries/week</Text>
          </View>
        </View>

        {/* Recent Deliveries */}
        <View style={styles.recentSection}>
          <Text style={styles.recentTitle}>Recent Deliveries</Text>
          {recentDeliveries.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No deliveries yet · Start accepting orders!</Text>
            </View>
          ) : (
            recentDeliveries.map(d => (
              <View key={d.id} style={styles.recentCard} testID={`earning-${d.id}`}>
                <View style={styles.recentLeft}>
                  <Text style={styles.recentId}>#{d.id?.slice(-6).toUpperCase()}</Text>
                  <Text style={styles.recentCustomer}>{d.user_name}</Text>
                  <Text style={styles.recentDate}>
                    {new Date(d.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
                <View style={styles.recentRight}>
                  <Text style={styles.recentEarning}>+₹{EARNING_PER_DELIVERY}</Text>
                  <Text style={styles.recentStatus}>Delivered ✓</Text>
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
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  title: { color: COLORS.white, fontSize: 24, fontWeight: '800' },
  subtitle: { color: COLORS.gray, fontSize: 14, marginTop: 2 },
  heroCard: { marginHorizontal: 16, borderRadius: RAD.xl, padding: 24, marginTop: 12, marginBottom: 16 },
  heroLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginBottom: 4 },
  heroAmount: { color: '#fff', fontSize: 42, fontWeight: '900', marginBottom: 4 },
  heroSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginBottom: 12 },
  heroRateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heroRate: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
  statsRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  statIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statAmount: { color: COLORS.white, fontSize: 18, fontWeight: '800', marginBottom: 2 },
  statLabel: { color: COLORS.gray, fontSize: 11, marginBottom: 2 },
  statCount: { color: COLORS.darkGray, fontSize: 10 },
  payoutCard: { marginHorizontal: 16, backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 16, borderWidth: 1, borderColor: COLORS.border, marginBottom: 20 },
  payoutRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  payoutTitle: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  payoutItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  payoutDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.orange, marginTop: 6 },
  payoutText: { color: COLORS.gray, fontSize: 13, flex: 1, lineHeight: 19 },
  recentSection: { paddingHorizontal: 16 },
  recentTitle: { color: COLORS.white, fontSize: 17, fontWeight: '700', marginBottom: 12 },
  emptyWrap: { alignItems: 'center', paddingVertical: 24 },
  emptyText: { color: COLORS.gray, fontSize: 13 },
  recentCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RAD.md, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  recentLeft: {},
  recentId: { color: COLORS.white, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  recentCustomer: { color: COLORS.gray, fontSize: 12, marginBottom: 2 },
  recentDate: { color: COLORS.darkGray, fontSize: 11 },
  recentRight: { alignItems: 'flex-end' },
  recentEarning: { color: COLORS.green, fontSize: 18, fontWeight: '800' },
  recentStatus: { color: COLORS.green, fontSize: 11, marginTop: 3 },
});
