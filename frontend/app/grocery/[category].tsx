import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, RAD } from '../../utils/theme';
import { api } from '../../utils/api';
import { useCart } from '../../context/CartContext';

const CAT_NAMES: Record<string, { name: string; emoji: string; color: string }> = {
  'fruits-veggies': { name: 'Fruits & Veggies', emoji: '🥦', color: '#10B981' },
  'dairy-eggs': { name: 'Dairy & Eggs', emoji: '🥚', color: '#F59E0B' },
  'snacks': { name: 'Snacks', emoji: '🍿', color: '#EF4444' },
  'beverages': { name: 'Beverages', emoji: '🧃', color: '#3B82F6' },
  'bakery': { name: 'Bakery', emoji: '🍞', color: '#D97706' },
  'cleaning': { name: 'Cleaning', emoji: '🧹', color: '#8B5CF6' },
};

export default function GroceryCategoryScreen() {
  const { category } = useLocalSearchParams<{ category: string }>();
  const router = useRouter();
  const { addItem, items, updateQty } = useCart();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const catInfo = CAT_NAMES[category] || { name: category, emoji: '🛒', color: COLORS.orange };

  useEffect(() => {
    api.get(`/api/products?category=${category}&limit=50`)
      .then(data => setProducts(data || []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [category]);

  const getCartQty = (id: string) => items.find(i => i.id === id)?.quantity || 0;

  const filtered = search
    ? products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
    : products;

  const renderProduct = ({ item: p }: { item: any }) => {
    const qty = getCartQty(p.id);
    return (
      <TouchableOpacity
        testID={`product-${p.id}`}
        style={styles.card}
        onPress={() => router.push(`/product/${p.id}`)}
      >
        <View style={[styles.emojiWrap, { backgroundColor: catInfo.color + '25' }]}>
          <Text style={styles.emoji}>{p.emoji}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{p.name}</Text>
          <Text style={styles.unit}>{p.unit}</Text>
          <Text style={styles.desc} numberOfLines={1}>{p.description}</Text>
        </View>
        <View style={styles.right}>
          <Text style={styles.price}>₹{p.price}</Text>
          {qty === 0 ? (
            <TouchableOpacity
              testID={`add-${p.id}`}
              style={styles.addBtn}
              onPress={() => addItem({ id: p.id, name: p.name, price: p.price, emoji: p.emoji })}
            >
              <Text style={styles.addBtnText}>+ Add</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.qtyRow}>
              <TouchableOpacity testID={`dec-${p.id}`} style={styles.qtyBtn} onPress={() => updateQty(p.id, qty - 1)}>
                <Ionicons name="remove" size={14} color={COLORS.orange} />
              </TouchableOpacity>
              <Text style={styles.qtyNum}>{qty}</Text>
              <TouchableOpacity testID={`inc-${p.id}`} style={styles.qtyBtn} onPress={() => updateQty(p.id, qty + 1)}>
                <Ionicons name="add" size={14} color={COLORS.orange} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.white} />
        </TouchableOpacity>
        <View style={styles.headerTitle}>
          <Text style={styles.titleEmoji}>{catInfo.emoji}</Text>
          <Text style={styles.titleText}>{catInfo.name}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <Ionicons name="search" size={16} color={COLORS.darkGray} />
        <TextInput
          testID="category-search"
          style={styles.searchInput}
          placeholder={`Search in ${catInfo.name}...`}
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
          renderItem={renderProduct}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No products found</Text>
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
  headerTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  titleEmoji: { fontSize: 22 },
  titleText: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  searchRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginBottom: 14, backgroundColor: COLORS.surface2, borderRadius: RAD.md, paddingHorizontal: 14, height: 46, gap: 8 },
  searchInput: { flex: 1, color: COLORS.white, fontSize: 14 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.border },
  emojiWrap: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  emoji: { fontSize: 28 },
  info: { flex: 1, marginRight: 8 },
  name: { color: COLORS.white, fontSize: 14, fontWeight: '600' },
  unit: { color: COLORS.orange, fontSize: 12, marginTop: 2 },
  desc: { color: COLORS.gray, fontSize: 11, marginTop: 3 },
  right: { alignItems: 'flex-end', gap: 8 },
  price: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  addBtn: { backgroundColor: COLORS.orange, borderRadius: RAD.sm, paddingHorizontal: 14, paddingVertical: 6 },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, borderColor: COLORS.orange, alignItems: 'center', justifyContent: 'center' },
  qtyNum: { color: COLORS.white, fontSize: 14, fontWeight: '700', minWidth: 20, textAlign: 'center' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: COLORS.gray, fontSize: 16 },
});
