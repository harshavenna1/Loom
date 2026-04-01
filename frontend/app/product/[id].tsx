import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, RAD } from '../../utils/theme';
import { api } from '../../utils/api';
import { useCart } from '../../context/CartContext';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { addItem, items, updateQty } = useCart();
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);

  useEffect(() => {
    api.get(`/api/products/${id}`)
      .then(data => {
        setProduct(data);
        return api.get(`/api/products?category=${data.category}&limit=6`);
      })
      .then(related => setRelatedProducts((related || []).filter((r: any) => r.id !== id)))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const cartItem = items.find(i => i.id === id);
  const qty = cartItem?.quantity || 0;

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ActivityIndicator color={COLORS.orange} size="large" style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.white} />
        </TouchableOpacity>
        <View style={styles.center}><Text style={styles.errorText}>Product not found</Text></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Product Details</Text>
        <TouchableOpacity testID="cart-icon-btn" onPress={() => router.push('/(tabs)/cart')} style={styles.cartBtn}>
          <Ionicons name="cart-outline" size={22} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {/* Product Hero */}
        <LinearGradient colors={['#1A1A24', '#2A2A35']} style={styles.heroSection}>
          <Text style={styles.heroEmoji}>{product.emoji}</Text>
        </LinearGradient>

        {/* Product Info */}
        <View style={styles.infoSection}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{product.category.replace(/-/g, ' ')}</Text>
          </View>
          <Text style={styles.productName}>{product.name}</Text>
          <Text style={styles.productUnit}>{product.unit}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{product.price}</Text>
            <View style={styles.stockBadge}>
              <Text style={styles.stockText}>{product.stock > 10 ? '✅ In Stock' : product.stock > 0 ? `⚠️ ${product.stock} left` : '❌ Out of Stock'}</Text>
            </View>
          </View>

          <View style={styles.divider} />
          <Text style={styles.descTitle}>About this product</Text>
          <Text style={styles.desc}>{product.description}</Text>

          {/* Related */}
          {relatedProducts.length > 0 && (
            <>
              <Text style={styles.relatedTitle}>More in this category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.relatedScroll}>
                {relatedProducts.map(p => (
                  <TouchableOpacity
                    key={p.id}
                    testID={`related-${p.id}`}
                    style={styles.relatedCard}
                    onPress={() => router.push(`/product/${p.id}`)}
                  >
                    <Text style={styles.relatedEmoji}>{p.emoji}</Text>
                    <Text style={styles.relatedName} numberOfLines={2}>{p.name}</Text>
                    <Text style={styles.relatedPrice}>₹{p.price}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}
        </View>
      </ScrollView>

      {/* Add to Cart Footer */}
      <View style={styles.footer}>
        <View>
          <Text style={styles.footerPrice}>₹{product.price}</Text>
          <Text style={styles.footerUnit}>per {product.unit}</Text>
        </View>
        {qty === 0 ? (
          <TouchableOpacity
            testID="add-to-cart-btn"
            onPress={() => addItem({ id: product.id, name: product.name, price: product.price, emoji: product.emoji })}
          >
            <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addBtn}>
              <Ionicons name="cart-outline" size={18} color="#fff" />
              <Text style={styles.addBtnText}>Add to Cart</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <View style={styles.qtyControl}>
            <TouchableOpacity testID="decrease-qty" style={styles.qtyBtn} onPress={() => updateQty(id, qty - 1)}>
              <Ionicons name="remove" size={20} color={COLORS.orange} />
            </TouchableOpacity>
            <Text style={styles.qtyNum}>{qty}</Text>
            <TouchableOpacity testID="increase-qty" style={styles.qtyBtn} onPress={() => updateQty(id, qty + 1)}>
              <Ionicons name="add" size={20} color={COLORS.orange} />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: COLORS.white, fontSize: 17, fontWeight: '700' },
  cartBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  heroSection: { height: 220, alignItems: 'center', justifyContent: 'center', marginHorizontal: 16, borderRadius: RAD.xl },
  heroEmoji: { fontSize: 100 },
  infoSection: { paddingHorizontal: 16, paddingTop: 20 },
  categoryBadge: { backgroundColor: COLORS.surface2, alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, borderRadius: RAD.pill, marginBottom: 12 },
  categoryBadgeText: { color: COLORS.gray, fontSize: 12, textTransform: 'capitalize' },
  productName: { color: COLORS.white, fontSize: 26, fontWeight: '800', marginBottom: 4 },
  productUnit: { color: COLORS.orange, fontSize: 14, fontWeight: '600', marginBottom: 16 },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
  price: { color: COLORS.white, fontSize: 32, fontWeight: '900' },
  stockBadge: { backgroundColor: COLORS.surface2, paddingHorizontal: 12, paddingVertical: 6, borderRadius: RAD.pill },
  stockText: { color: COLORS.white, fontSize: 13 },
  divider: { height: 1, backgroundColor: COLORS.border, marginBottom: 16 },
  descTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700', marginBottom: 8 },
  desc: { color: COLORS.gray, fontSize: 14, lineHeight: 22 },
  relatedTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700', marginTop: 24, marginBottom: 12 },
  relatedScroll: { marginBottom: 8 },
  relatedCard: { width: 110, backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 12, marginRight: 10, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  relatedEmoji: { fontSize: 36, marginBottom: 8 },
  relatedName: { color: COLORS.white, fontSize: 12, textAlign: 'center', marginBottom: 6 },
  relatedPrice: { color: COLORS.orange, fontSize: 13, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: COLORS.gray, fontSize: 16 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footerPrice: { color: COLORS.white, fontSize: 22, fontWeight: '800' },
  footerUnit: { color: COLORS.gray, fontSize: 12 },
  addBtn: { flexDirection: 'row', alignItems: 'center', borderRadius: RAD.pill, paddingHorizontal: 28, paddingVertical: 14, gap: 8 },
  addBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  qtyControl: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface2, borderRadius: RAD.pill, paddingHorizontal: 8, gap: 12 },
  qtyBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  qtyNum: { color: COLORS.white, fontSize: 18, fontWeight: '700', minWidth: 32, textAlign: 'center' },
});
