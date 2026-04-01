import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCart } from '../../context/CartContext';
import { COLORS, RAD } from '../../utils/theme';

const DELIVERY_FEE = 29;

export default function CartScreen() {
  const router = useRouter();
  const { items, updateQty, removeItem, total, count, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Cart</Text>
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySubtitle}>Add items from groceries to get started</Text>
          <TouchableOpacity
            testID="start-shopping-btn"
            style={styles.shopBtn}
            onPress={() => router.push('/(tabs)/home')}
          >
            <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.shopBtnGrad}>
              <Text style={styles.shopBtnText}>Start Shopping</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const grandTotal = total + DELIVERY_FEE;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Cart</Text>
        <TouchableOpacity testID="clear-cart-btn" onPress={() => Alert.alert('Clear Cart', 'Remove all items?', [
          { text: 'Cancel' },
          { text: 'Clear', style: 'destructive', onPress: clearCart },
        ])}>
          <Text style={styles.clearText}>Clear All</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        {/* Items */}
        {items.map(item => (
          <View key={item.id} style={styles.itemCard} testID={`cart-item-${item.id}`}>
            <View style={styles.itemEmoji}>
              <Text style={styles.emojiText}>{item.emoji}</Text>
            </View>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemPrice}>₹{item.price} each</Text>
            </View>
            <View style={styles.qtyControls}>
              <TouchableOpacity
                testID={`decrease-${item.id}`}
                style={styles.qtyBtn}
                onPress={() => updateQty(item.id, item.quantity - 1)}
              >
                <Ionicons name="remove" size={16} color={COLORS.orange} />
              </TouchableOpacity>
              <Text style={styles.qtyText}>{item.quantity}</Text>
              <TouchableOpacity
                testID={`increase-${item.id}`}
                style={styles.qtyBtn}
                onPress={() => updateQty(item.id, item.quantity + 1)}
              >
                <Ionicons name="add" size={16} color={COLORS.orange} />
              </TouchableOpacity>
            </View>
            <Text style={styles.itemTotal}>₹{item.price * item.quantity}</Text>
          </View>
        ))}

        {/* Price Breakdown */}
        <View style={styles.priceBox}>
          <Text style={styles.priceBoxTitle}>Price Details</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Items ({count})</Text>
            <Text style={styles.priceValue}>₹{total}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Delivery Fee</Text>
            <Text style={styles.priceValue}>₹{DELIVERY_FEE}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.priceRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>₹{grandTotal}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Checkout Button */}
      <View style={styles.checkoutWrap}>
        <TouchableOpacity
          testID="checkout-btn"
          onPress={() => router.push('/checkout')}
        >
          <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.checkoutBtn}>
            <Text style={styles.checkoutText}>Proceed to Checkout · ₹{grandTotal}</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 16 },
  headerTitle: { color: COLORS.white, fontSize: 22, fontWeight: '800' },
  clearText: { color: COLORS.red, fontSize: 14, fontWeight: '500' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 80 },
  emptyEmoji: { fontSize: 72, marginBottom: 16 },
  emptyTitle: { color: COLORS.white, fontSize: 22, fontWeight: '700', marginBottom: 8 },
  emptySubtitle: { color: COLORS.gray, fontSize: 14, marginBottom: 32 },
  shopBtn: { borderRadius: RAD.pill, overflow: 'hidden' },
  shopBtnGrad: { paddingHorizontal: 32, paddingVertical: 16 },
  shopBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  itemCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  itemEmoji: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  emojiText: { fontSize: 24 },
  itemInfo: { flex: 1 },
  itemName: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
  itemPrice: { color: COLORS.gray, fontSize: 12, marginTop: 3 },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 12 },
  qtyBtn: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: COLORS.orange, alignItems: 'center', justifyContent: 'center' },
  qtyText: { color: COLORS.white, fontSize: 15, fontWeight: '700', minWidth: 24, textAlign: 'center' },
  itemTotal: { color: COLORS.white, fontSize: 14, fontWeight: '800', minWidth: 46, textAlign: 'right' },
  priceBox: { backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 16, marginTop: 8, borderWidth: 1, borderColor: COLORS.border },
  priceBoxTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700', marginBottom: 14 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  priceLabel: { color: COLORS.gray, fontSize: 14 },
  priceValue: { color: COLORS.white, fontSize: 14 },
  divider: { height: 1, backgroundColor: COLORS.border, marginBottom: 10 },
  totalLabel: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  totalValue: { color: COLORS.orange, fontSize: 18, fontWeight: '800' },
  checkoutWrap: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: COLORS.border, backgroundColor: COLORS.bg },
  checkoutBtn: { borderRadius: RAD.pill, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  checkoutText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
