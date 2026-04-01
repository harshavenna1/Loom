import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../utils/api';
import { COLORS, RAD } from '../../utils/theme';

const EARNING_PER_DELIVERY = 50;

export default function PartnerHistoryScreen() {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadHistory = async () => {
    try {
      const partnerId = await AsyncStorage.getItem('@loom_partner_id');
      if (!partnerId) return;
      const data = await api.get(`/api/orders?partner_id=${partnerId}&status=delivered&limit=50`);
      setDeliveries(data || []);
    } catch {
      setDeliveries([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(useCallback(() => { loadHistory(); }, []));

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card} testID={`history-${item.id}`}>
      <View style={styles.cardLeft}>
        <View style={styles.iconWrap}>
          <Ionicons name="checkmark-circle" size={24} color={COLORS.green} />
        </View>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.orderId}>Order #{item.id?.slice(-6).toUpperCase()}</Text>
        <Text style={styles.customerName}>{item.user_name} · {item.user_phone}</Text>
        <Text style={styles.address} numberOfLines={1}>{item.address}</Text>
        <Text style={styles.itemsSummary} numberOfLines={1}>
          {item.items?.slice(0, 2).map((i: any) => `${i.emoji} ${i.name}`).join('  ')}
          {item.items?.length > 2 ? ` +${item.items.length - 2} more` : ''}
        </Text>
        <Text style={styles.date}>
          {new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.earning}>+₹{EARNING_PER_DELIVERY}</Text>
        <View style={styles.deliveredBadge}>
          <Text style={styles.deliveredBadgeText}>Delivered</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Delivery History</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{deliveries.length} drops</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.orange} size="large" style={{ marginTop: 60 }} />
      ) : deliveries.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyEmoji}>📭</Text>
          <Text style={styles.emptyTitle}>No deliveries yet</Text>
          <Text style={styles.emptySub}>Your completed deliveries will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={deliveries}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadHistory(); }} tintColor={COLORS.orange} />
          }
          ListHeaderComponent={
            <View style={styles.summaryBar}>
              <Ionicons name="trophy" size={16} color={COLORS.yellow} />
              <Text style={styles.summaryText}>
                Total earned: ₹{deliveries.length * EARNING_PER_DELIVERY} across {deliveries.length} deliveries
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 16, gap: 10 },
  title: { color: COLORS.white, fontSize: 22, fontWeight: '800', flex: 1 },
  countBadge: { backgroundColor: COLORS.surface2, paddingHorizontal: 12, paddingVertical: 5, borderRadius: RAD.pill },
  countText: { color: COLORS.gray, fontSize: 13, fontWeight: '600' },
  summaryBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RAD.md, padding: 12, marginBottom: 14, gap: 8, borderWidth: 1, borderColor: COLORS.border },
  summaryText: { color: COLORS.white, fontSize: 13, fontWeight: '600', flex: 1 },
  card: { flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  cardLeft: { marginRight: 12 },
  iconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#10B98115', alignItems: 'center', justifyContent: 'center' },
  cardInfo: { flex: 1 },
  orderId: { color: COLORS.white, fontSize: 14, fontWeight: '700', marginBottom: 3 },
  customerName: { color: COLORS.gray, fontSize: 12, marginBottom: 3 },
  address: { color: COLORS.white, fontSize: 12, marginBottom: 3 },
  itemsSummary: { color: COLORS.gray, fontSize: 11, marginBottom: 4 },
  date: { color: COLORS.darkGray, fontSize: 11 },
  cardRight: { alignItems: 'flex-end', justifyContent: 'space-between' },
  earning: { color: COLORS.green, fontSize: 16, fontWeight: '800' },
  deliveredBadge: { backgroundColor: '#10B98120', paddingHorizontal: 8, paddingVertical: 4, borderRadius: RAD.sm },
  deliveredBadgeText: { color: COLORS.green, fontSize: 11, fontWeight: '600' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  emptyEmoji: { fontSize: 64, marginBottom: 16 },
  emptyTitle: { color: COLORS.white, fontSize: 20, fontWeight: '700', marginBottom: 8 },
  emptySub: { color: COLORS.gray, fontSize: 14, textAlign: 'center' },
});
