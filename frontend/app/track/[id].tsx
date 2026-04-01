import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../../utils/api';
import { COLORS, RAD } from '../../utils/theme';

const ORDER_STEPS = [
  { key: 'pending', label: 'Order Received', icon: '📱', desc: 'We have received your order' },
  { key: 'confirmed', label: 'Confirmed', icon: '✅', desc: 'Your order is confirmed' },
  { key: 'preparing', label: 'Preparing', icon: '🍱', desc: 'Your items are being packed' },
  { key: 'assigned', label: 'Partner Assigned', icon: '🛵', desc: 'Delivery partner is on the way' },
  { key: 'out_for_delivery', label: 'Out for Delivery', icon: '📦', desc: 'Almost there!' },
  { key: 'delivered', label: 'Delivered', icon: '🎉', desc: 'Enjoy your order!' },
];

const BOOKING_STEPS = [
  { key: 'pending', label: 'Booking Received', icon: '📱', desc: 'Your booking is confirmed' },
  { key: 'confirmed', label: 'Pro Assigned', icon: '✅', desc: 'A professional has been assigned' },
  { key: 'en_route', label: 'On the Way', icon: '🚗', desc: 'Professional is coming to you' },
  { key: 'in_progress', label: 'In Progress', icon: '🔧', desc: 'Service is being performed' },
  { key: 'completed', label: 'Completed', icon: '🎉', desc: 'Service completed successfully!' },
];

const ORDER_STATUS_NEXT: Record<string, string> = {
  pending: 'confirmed', confirmed: 'preparing', preparing: 'assigned',
  assigned: 'out_for_delivery', out_for_delivery: 'delivered',
};

const BOOKING_STATUS_NEXT: Record<string, string> = {
  pending: 'confirmed', confirmed: 'en_route', en_route: 'in_progress', in_progress: 'completed',
};

export default function TrackScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const isBooking = rawId?.startsWith('b_');
  const actualId = rawId?.replace(/^[ob]_/, '');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const steps = isBooking ? BOOKING_STEPS : ORDER_STEPS;
  const nextStatusMap = isBooking ? BOOKING_STATUS_NEXT : ORDER_STATUS_NEXT;

  const fetchData = async () => {
    try {
      const endpoint = isBooking ? `/api/bookings/${actualId}` : `/api/orders/${actualId}`;
      const result = await api.get(endpoint);
      setData(result);
    } catch {
      Alert.alert('Error', 'Could not fetch tracking information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [actualId]);

  const currentStepIdx = data ? steps.findIndex(s => s.key === data.status) : 0;

  const handleSimulateNext = async () => {
    if (!data) return;
    const nextStatus = nextStatusMap[data.status];
    if (!nextStatus) { Alert.alert('Done!', 'This order is already completed.'); return; }

    setUpdating(true);
    try {
      const endpoint = isBooking ? `/api/bookings/${actualId}/status` : `/api/orders/${actualId}/status`;
      const updated = await api.patch(endpoint, { status: nextStatus });
      setData(updated);

      // Update AsyncStorage
      const storageKey = isBooking ? '@loom_bookings' : '@loom_orders';
      const stored = await AsyncStorage.getItem(storageKey);
      if (stored) {
        const list = JSON.parse(stored);
        const idx = list.findIndex((item: any) => item.id === actualId);
        if (idx !== -1) { list[idx] = updated; await AsyncStorage.setItem(storageKey, JSON.stringify(list)); }
      }
    } catch {
      Alert.alert('Error', 'Could not update status.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ActivityIndicator color={COLORS.orange} size="large" style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  if (!data) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.center}>
          <Text style={styles.errorText}>Could not load tracking info.</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/orders')}>
            <Text style={styles.backLink}>← Go to My Orders</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isCompleted = isBooking ? data.status === 'completed' : data.status === 'delivered';
  const currentStep = steps[currentStepIdx];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradientHeader}>
        <TouchableOpacity testID="back-btn" onPress={() => router.push('/(tabs)/orders')} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{isBooking ? 'Booking Tracking' : 'Order Tracking'}</Text>
          <Text style={styles.headerSub}>#{actualId?.slice(-6).toUpperCase()}</Text>
        </View>
        <TouchableOpacity testID="refresh-btn" onPress={fetchData} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={20} color="#fff" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Status Hero */}
        <View style={styles.statusHero}>
          <Text style={styles.statusEmoji}>{currentStep?.icon}</Text>
          <Text style={styles.statusTitle}>{currentStep?.label}</Text>
          <Text style={styles.statusDesc}>{currentStep?.desc}</Text>
        </View>

        {/* Timeline */}
        <View style={styles.timelineSection}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          {steps.map((step, i) => {
            const isDone = i <= currentStepIdx;
            const isCurrent = i === currentStepIdx;
            return (
              <View key={step.key} style={styles.timelineItem} testID={`step-${step.key}`}>
                <View style={styles.timelineLeft}>
                  <View style={[styles.timelineDot, isDone && styles.timelineDotDone, isCurrent && styles.timelineDotCurrent]}>
                    {isDone ? <Ionicons name="checkmark" size={12} color="#fff" /> : <View style={styles.dotInner} />}
                  </View>
                  {i < steps.length - 1 && <View style={[styles.timelineLine, isDone && i < currentStepIdx && styles.timelineLineDone]} />}
                </View>
                <View style={styles.timelineContent}>
                  <Text style={[styles.timelineLabel, isCurrent && styles.timelineLabelCurrent]}>{step.icon} {step.label}</Text>
                  {isCurrent && <Text style={styles.timelineDesc}>{step.desc}</Text>}
                </View>
              </View>
            );
          })}
        </View>

        {/* Order/Booking Details */}
        <View style={styles.detailsSection}>
          <Text style={styles.sectionTitle}>{isBooking ? 'Booking Details' : 'Order Details'}</Text>
          {isBooking ? (
            <View style={styles.detailCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Service</Text>
                <Text style={styles.detailVal}>{data.service_emoji} {data.service_name}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Date</Text>
                <Text style={styles.detailVal}>{data.date}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Time Slot</Text>
                <Text style={styles.detailVal}>{data.time_slot}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Address</Text>
                <Text style={styles.detailVal}>{data.address}</Text>
              </View>
              <View style={[styles.detailRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalVal}>₹{data.price}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.detailCard}>
              {data.items?.map((item: any, i: number) => (
                <View key={i} style={styles.detailRow}>
                  <Text style={styles.detailLabel}>{item.emoji} {item.name}</Text>
                  <Text style={styles.detailVal}>×{item.quantity}  ₹{item.price * item.quantity}</Text>
                </View>
              ))}
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Delivery Address</Text>
                <Text style={styles.detailVal}>{data.address}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Payment</Text>
                <Text style={styles.detailVal}>{data.payment_method?.toUpperCase()}</Text>
              </View>
              <View style={[styles.detailRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total Paid</Text>
                <Text style={styles.totalVal}>₹{data.total}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Demo: Simulate Next Status */}
        {!isCompleted && (
          <View style={styles.demoSection}>
            <Text style={styles.demoTitle}>🎮 Demo Mode</Text>
            <Text style={styles.demoDesc}>Simulate status progression for testing</Text>
            <TouchableOpacity testID="simulate-btn" onPress={handleSimulateNext} disabled={updating} style={styles.simulateBtn}>
              {updating ? <ActivityIndicator color={COLORS.orange} /> : (
                <Text style={styles.simulateBtnText}>Advance to Next Status →</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {isCompleted && (
          <View style={styles.completedWrap}>
            <Text style={styles.completedEmoji}>🎉</Text>
            <Text style={styles.completedText}>{isBooking ? 'Service Completed!' : 'Order Delivered!'}</Text>
            <Text style={styles.completedSub}>Thank you for using Loom!</Text>
            <TouchableOpacity testID="shop-again-btn" onPress={() => router.push('/(tabs)/home')}>
              <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.shopAgainBtn}>
                <Text style={styles.shopAgainText}>{isBooking ? 'Book Again' : 'Shop Again'}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  gradientHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  refreshBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  statusHero: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16 },
  statusEmoji: { fontSize: 64, marginBottom: 12 },
  statusTitle: { color: COLORS.white, fontSize: 24, fontWeight: '800', marginBottom: 6 },
  statusDesc: { color: COLORS.gray, fontSize: 14, textAlign: 'center' },
  timelineSection: { paddingHorizontal: 16, marginBottom: 24 },
  sectionTitle: { color: COLORS.white, fontSize: 17, fontWeight: '700', marginBottom: 16 },
  timelineItem: { flexDirection: 'row', marginBottom: 4 },
  timelineLeft: { alignItems: 'center', width: 32, marginRight: 12 },
  timelineDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: COLORS.border },
  timelineDotDone: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  timelineDotCurrent: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  dotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.darkGray },
  timelineLine: { width: 2, height: 40, backgroundColor: COLORS.surface2, marginTop: 4 },
  timelineLineDone: { backgroundColor: COLORS.green },
  timelineContent: { flex: 1, paddingBottom: 28 },
  timelineLabel: { color: COLORS.gray, fontSize: 14, paddingTop: 4 },
  timelineLabelCurrent: { color: COLORS.white, fontWeight: '700', fontSize: 15 },
  timelineDesc: { color: COLORS.orange, fontSize: 12, marginTop: 4 },
  detailsSection: { paddingHorizontal: 16, marginBottom: 24 },
  detailCard: { backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  detailLabel: { color: COLORS.gray, fontSize: 13, flex: 1 },
  detailVal: { color: COLORS.white, fontSize: 13, fontWeight: '500', flex: 1, textAlign: 'right' },
  totalRow: { borderBottomWidth: 0, marginTop: 4 },
  totalLabel: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  totalVal: { color: COLORS.orange, fontSize: 18, fontWeight: '800', textAlign: 'right' },
  demoSection: { marginHorizontal: 16, backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 16, borderWidth: 1, borderColor: COLORS.border, marginBottom: 24 },
  demoTitle: { color: COLORS.white, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  demoDesc: { color: COLORS.gray, fontSize: 12, marginBottom: 12 },
  simulateBtn: { borderRadius: RAD.md, borderWidth: 1, borderColor: COLORS.orange, paddingVertical: 12, alignItems: 'center' },
  simulateBtnText: { color: COLORS.orange, fontSize: 14, fontWeight: '600' },
  completedWrap: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16 },
  completedEmoji: { fontSize: 72, marginBottom: 12 },
  completedText: { color: COLORS.white, fontSize: 24, fontWeight: '800', marginBottom: 6 },
  completedSub: { color: COLORS.gray, fontSize: 14, marginBottom: 24 },
  shopAgainBtn: { borderRadius: RAD.pill, paddingHorizontal: 36, paddingVertical: 16 },
  shopAgainText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  errorText: { color: COLORS.gray, fontSize: 16, marginBottom: 12 },
  backLink: { color: COLORS.orange, fontSize: 14, fontWeight: '600' },
});
