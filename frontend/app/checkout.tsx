import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCart } from '../context/CartContext';
import { api } from '../utils/api';
import { COLORS, RAD } from '../utils/theme';

const DELIVERY_FEE = 29;
const PAYMENT_METHODS = [
  { id: 'cod', label: 'Cash on Delivery', icon: '💵', desc: 'Pay when your order arrives' },
  { id: 'upi', label: 'UPI / Wallet', icon: '📱', desc: 'Pay via any UPI app (Demo)' },
];

export default function CheckoutScreen() {
  const router = useRouter();
  const { items, total, clearCart } = useCart();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [payment, setPayment] = useState('cod');
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('@loom_profile').then(p => {
      if (p) {
        const { name: n, phone: ph } = JSON.parse(p);
        setName(n || '');
        setPhone(ph || '');
      }
    });
  }, []);

  const grandTotal = total + DELIVERY_FEE;

  const handlePlaceOrder = async () => {
    if (!name.trim()) { Alert.alert('Name Required', 'Please enter your name.'); return; }
    if (!phone.trim()) { Alert.alert('Phone Required', 'Please enter your phone number.'); return; }
    if (!address.trim()) { Alert.alert('Address Required', 'Please enter your delivery address.'); return; }
    if (items.length === 0) { Alert.alert('Empty Cart', 'Your cart is empty.'); return; }

    setPlacing(true);
    try {
      const result = await api.post('/api/orders', {
        user_name: name.trim(),
        user_phone: phone.trim(),
        address: address.trim(),
        items: items.map(i => ({ id: i.id, name: i.name, price: i.price, emoji: i.emoji, quantity: i.quantity })),
        total: grandTotal,
        payment_method: payment,
      });

      const existing = await AsyncStorage.getItem('@loom_orders');
      const orders = existing ? JSON.parse(existing) : [];
      orders.push(result);
      await AsyncStorage.setItem('@loom_orders', JSON.stringify(orders));

      clearCart();
      router.replace(`/track/o_${result.id}`);
    } catch {
      Alert.alert('Order Failed', 'Please check your connection and try again.');
    } finally {
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Checkout</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Your cart is empty</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/home')}>
            <Text style={styles.shopLink}>Go Shopping →</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Checkout</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
          {/* Order Summary */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Order Summary</Text>
            {items.map(item => (
              <View key={item.id} style={styles.summaryItem} testID={`summary-${item.id}`}>
                <Text style={styles.summaryEmoji}>{item.emoji}</Text>
                <Text style={styles.summaryName}>{item.name}</Text>
                <Text style={styles.summaryQty}>×{item.quantity}</Text>
                <Text style={styles.summaryPrice}>₹{item.price * item.quantity}</Text>
              </View>
            ))}
          </View>

          {/* Delivery Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Delivery Details</Text>
            <TextInput
              testID="checkout-name"
              style={styles.input}
              placeholder="Your Name"
              placeholderTextColor={COLORS.darkGray}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              testID="checkout-phone"
              style={styles.input}
              placeholder="Phone Number"
              placeholderTextColor={COLORS.darkGray}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <TextInput
              testID="checkout-address"
              style={[styles.input, styles.addressInput]}
              placeholder="Delivery Address (flat, building, street, area)"
              placeholderTextColor={COLORS.darkGray}
              value={address}
              onChangeText={setAddress}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Payment Method */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            {PAYMENT_METHODS.map(m => (
              <TouchableOpacity
                key={m.id}
                testID={`payment-${m.id}`}
                style={[styles.paymentCard, payment === m.id && styles.paymentActive]}
                onPress={() => setPayment(m.id)}
              >
                <Text style={styles.paymentIcon}>{m.icon}</Text>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentLabel}>{m.label}</Text>
                  <Text style={styles.paymentDesc}>{m.desc}</Text>
                </View>
                <View style={[styles.radio, payment === m.id && styles.radioActive]}>
                  {payment === m.id && <View style={styles.radioDot} />}
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Price Breakdown */}
          <View style={styles.priceBox}>
            <Text style={styles.sectionTitle}>Price Details</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Items Total</Text>
              <Text style={styles.priceVal}>₹{total}</Text>
            </View>
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Delivery Fee</Text>
              <Text style={styles.priceVal}>₹{DELIVERY_FEE}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.priceRow}>
              <Text style={styles.totalLabel}>Grand Total</Text>
              <Text style={styles.totalVal}>₹{grandTotal}</Text>
            </View>
          </View>
        </ScrollView>

        {/* Place Order Button */}
        <View style={styles.footer}>
          <TouchableOpacity testID="place-order-btn" onPress={handlePlaceOrder} disabled={placing} style={{ flex: 1 }}>
            <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.placeBtn}>
              {placing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  <Text style={styles.placeBtnText}>Place Order · ₹{grandTotal}</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  section: { marginBottom: 24 },
  sectionTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700', marginBottom: 12 },
  summaryItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  summaryEmoji: { fontSize: 22, marginRight: 10 },
  summaryName: { flex: 1, color: COLORS.white, fontSize: 14 },
  summaryQty: { color: COLORS.gray, fontSize: 13, marginRight: 12 },
  summaryPrice: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  input: { backgroundColor: COLORS.surface2, borderRadius: RAD.md, paddingHorizontal: 14, paddingVertical: 14, color: COLORS.white, fontSize: 15, borderWidth: 1, borderColor: COLORS.border, marginBottom: 12 },
  addressInput: { height: 88, textAlignVertical: 'top', paddingTop: 14 },
  paymentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  paymentActive: { borderColor: COLORS.orange, backgroundColor: COLORS.orange + '10' },
  paymentIcon: { fontSize: 28, marginRight: 12 },
  paymentInfo: { flex: 1 },
  paymentLabel: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
  paymentDesc: { color: COLORS.gray, fontSize: 12, marginTop: 2 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: COLORS.gray, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: COLORS.orange },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.orange },
  priceBox: { backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  priceLabel: { color: COLORS.gray, fontSize: 14 },
  priceVal: { color: COLORS.white, fontSize: 14 },
  divider: { height: 1, backgroundColor: COLORS.border, marginBottom: 10 },
  totalLabel: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  totalVal: { color: COLORS.orange, fontSize: 20, fontWeight: '800' },
  footer: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.bg },
  placeBtn: { borderRadius: RAD.pill, paddingVertical: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  placeBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: COLORS.gray, fontSize: 18, marginBottom: 12 },
  shopLink: { color: COLORS.orange, fontSize: 15, fontWeight: '600' },
});
