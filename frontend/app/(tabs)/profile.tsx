import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RAD } from '../../utils/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [orderCount, setOrderCount] = useState(0);
  const [bookingCount, setBookingCount] = useState(0);
  const [editing, setEditing] = useState(false);

  const loadProfile = async () => {
    try {
      const profile = await AsyncStorage.getItem('@loom_profile');
      if (profile) {
        const { name: n, phone: p } = JSON.parse(profile);
        setName(n || '');
        setPhone(p || '');
      }
      const orders = await AsyncStorage.getItem('@loom_orders');
      const bookings = await AsyncStorage.getItem('@loom_bookings');
      setOrderCount(orders ? JSON.parse(orders).length : 0);
      setBookingCount(bookings ? JSON.parse(bookings).length : 0);
    } catch {}
  };

  useFocusEffect(useCallback(() => { loadProfile(); }, []));

  const saveProfile = async () => {
    try {
      await AsyncStorage.setItem('@loom_profile', JSON.stringify({ name, phone }));
      setEditing(false);
      Alert.alert('Saved!', 'Your profile has been updated.');
    } catch {
      Alert.alert('Error', 'Failed to save profile.');
    }
  };

  const MENU_ITEMS = [
    { icon: 'headset-outline', label: 'Customer Support', action: () => Alert.alert('Support', 'Contact us at support@loom.app') },
    { icon: 'star-outline', label: 'Rate Loom App', action: () => Alert.alert('Thank you!', 'We love your support ❤️') },
    { icon: 'information-circle-outline', label: 'About Loom', action: () => Alert.alert('Loom v1.0', 'Hyperlocal delivery & services — built for your neighbourhood.') },
    { icon: 'shield-checkmark-outline', label: 'Privacy Policy', action: () => Alert.alert('Privacy', 'Your data is safe with us.') },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradientHeader}>
            <View style={styles.avatarWrap}>
              <Text style={styles.avatarText}>{name ? name[0].toUpperCase() : '👤'}</Text>
            </View>
            <Text style={styles.profileName}>{name || 'Guest User'}</Text>
            <Text style={styles.profileSub}>{phone || 'Tap below to set up profile'}</Text>
          </LinearGradient>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{orderCount}</Text>
              <Text style={styles.statLabel}>Orders</Text>
            </View>
            <View style={[styles.statCard, styles.statDivider]}>
              <Text style={styles.statNum}>{bookingCount}</Text>
              <Text style={styles.statLabel}>Bookings</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>⭐</Text>
              <Text style={styles.statLabel}>Member</Text>
            </View>
          </View>

          {/* Profile Form */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>My Profile</Text>
              <TouchableOpacity testID="edit-profile-btn" onPress={() => setEditing(!editing)}>
                <Text style={styles.editBtn}>{editing ? 'Cancel' : 'Edit'}</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                testID="name-input"
                style={[styles.fieldInput, !editing && styles.fieldDisabled]}
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                placeholderTextColor={COLORS.darkGray}
                editable={editing}
              />
            </View>
            <View style={styles.fieldWrap}>
              <Text style={styles.fieldLabel}>Phone Number</Text>
              <TextInput
                testID="phone-input"
                style={[styles.fieldInput, !editing && styles.fieldDisabled]}
                value={phone}
                onChangeText={setPhone}
                placeholder="+91 XXXXX XXXXX"
                placeholderTextColor={COLORS.darkGray}
                keyboardType="phone-pad"
                editable={editing}
              />
            </View>

            {editing && (
              <TouchableOpacity testID="save-profile-btn" onPress={saveProfile}>
                <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.saveBtn}>
                  <Text style={styles.saveBtnText}>Save Profile</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>

          {/* Menu */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>More</Text>
            {MENU_ITEMS.map((item, idx) => (
              <TouchableOpacity
                key={idx}
                testID={`menu-${idx}`}
                style={styles.menuItem}
                onPress={item.action}
              >
                <View style={styles.menuIcon}>
                  <Ionicons name={item.icon as any} size={20} color={COLORS.orange} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Ionicons name="chevron-forward" size={16} color={COLORS.darkGray} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Partner CTA */}
          <TouchableOpacity
            testID="partner-cta-btn"
            style={styles.partnerCta}
            onPress={() => router.push('/partner-login')}
          >
            <LinearGradient
              colors={['#FF6B3520', '#9B59B620']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.partnerCtaGrad}
            >
              <View style={styles.partnerCtaLeft}>
                <Text style={styles.partnerCtaIcon}>🛵</Text>
                <View>
                  <Text style={styles.partnerCtaTitle}>Deliver with Loom</Text>
                  <Text style={styles.partnerCtaSub}>Earn ₹50 per delivery · Flexible hours</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.orange} />
            </LinearGradient>
          </TouchableOpacity>

          <Text style={styles.version}>Loom v1.0 — Hyperlocal made easy 🌟</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  gradientHeader: { alignItems: 'center', paddingTop: 32, paddingBottom: 32 },
  avatarWrap: { width: 80, height: 80, borderRadius: 40, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  avatarText: { fontSize: 36, color: '#fff' },
  profileName: { color: '#fff', fontSize: 22, fontWeight: '800' },
  profileSub: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 },
  statsRow: { flexDirection: 'row', backgroundColor: COLORS.surface, marginHorizontal: 16, marginTop: -1, borderRadius: RAD.lg, borderWidth: 1, borderColor: COLORS.border },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  statDivider: { borderLeftWidth: 1, borderRightWidth: 1, borderColor: COLORS.border },
  statNum: { color: COLORS.white, fontSize: 22, fontWeight: '800' },
  statLabel: { color: COLORS.gray, fontSize: 12, marginTop: 4 },
  section: { marginHorizontal: 16, marginTop: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { color: COLORS.white, fontSize: 17, fontWeight: '700' },
  editBtn: { color: COLORS.orange, fontSize: 14, fontWeight: '600' },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { color: COLORS.gray, fontSize: 12, marginBottom: 6 },
  fieldInput: { backgroundColor: COLORS.surface2, borderRadius: RAD.md, paddingHorizontal: 14, paddingVertical: 14, color: COLORS.white, fontSize: 15, borderWidth: 1, borderColor: COLORS.border },
  fieldDisabled: { opacity: 0.7 },
  saveBtn: { borderRadius: RAD.pill, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  menuItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RAD.md, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: COLORS.border },
  menuIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FF6B3520', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  menuLabel: { flex: 1, color: COLORS.white, fontSize: 14, fontWeight: '500' },
  version: { color: COLORS.darkGray, fontSize: 12, textAlign: 'center', marginTop: 24, marginBottom: 8 },
  partnerCta: { marginHorizontal: 16, marginTop: 20, borderRadius: RAD.lg, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.orange + '40' },
  partnerCtaGrad: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  partnerCtaLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  partnerCtaIcon: { fontSize: 32 },
  partnerCtaTitle: { color: COLORS.white, fontSize: 15, fontWeight: '700', marginBottom: 2 },
  partnerCtaSub: { color: COLORS.gray, fontSize: 12 },
});
