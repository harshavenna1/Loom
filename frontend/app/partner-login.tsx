import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  Alert, KeyboardAvoidingView, Platform, Image, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RAD } from '../utils/theme';

const generatePartnerId = () =>
  `P${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

export default function PartnerLoginScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [vehicle, setVehicle] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!name.trim()) { Alert.alert('Name Required', 'Please enter your full name.'); return; }
    if (!phone.trim() || phone.length < 10) { Alert.alert('Phone Required', 'Please enter a valid 10-digit phone number.'); return; }

    setLoading(true);
    try {
      const existing = await AsyncStorage.getItem('@loom_partner_id');
      const partnerId = existing || generatePartnerId();

      await AsyncStorage.setItem('@loom_partner_id', partnerId);
      await AsyncStorage.setItem('@loom_partner_name', name.trim());
      await AsyncStorage.setItem('@loom_partner_phone', phone.trim());
      if (vehicle.trim()) await AsyncStorage.setItem('@loom_partner_vehicle', vehicle.trim());

      router.replace('/(partner)/dashboard');
    } catch {
      Alert.alert('Error', 'Could not save profile. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
          {/* Back button */}
          <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>

          {/* Hero */}
          <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <Image
              source={{ uri: 'https://customer-assets.emergentagent.com/job_4f8f74e3-2e16-4f8e-bf1f-22312af301da/artifacts/ff6wsvmz_Loom_Logo.png' }}
              style={styles.logo}
              resizeMode="contain"
            />
            <View style={styles.partnerBadge}>
              <Text style={styles.partnerBadgeText}>🛵 DELIVERY PARTNER</Text>
            </View>
            <Text style={styles.heroTitle}>Start Delivering</Text>
            <Text style={styles.heroSub}>Earn ₹50 per delivery · Flexible hours</Text>
          </LinearGradient>

          {/* Benefits */}
          <View style={styles.benefitsRow}>
            {[
              { icon: '💰', label: '₹50/delivery' },
              { icon: '⏰', label: 'Your hours' },
              { icon: '📍', label: 'Local area' },
            ].map(b => (
              <View key={b.label} style={styles.benefitCard}>
                <Text style={styles.benefitIcon}>{b.icon}</Text>
                <Text style={styles.benefitLabel}>{b.label}</Text>
              </View>
            ))}
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Text style={styles.formTitle}>Your Details</Text>

            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              testID="partner-name-input"
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor={COLORS.darkGray}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Phone Number *</Text>
            <TextInput
              testID="partner-phone-input"
              style={styles.input}
              placeholder="10-digit mobile number"
              placeholderTextColor={COLORS.darkGray}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={10}
            />

            <Text style={styles.label}>Vehicle Type (optional)</Text>
            <TextInput
              testID="partner-vehicle-input"
              style={styles.input}
              placeholder="e.g. Bike, Scooter, Cycle"
              placeholderTextColor={COLORS.darkGray}
              value={vehicle}
              onChangeText={setVehicle}
            />

            <TouchableOpacity testID="partner-login-btn" onPress={handleLogin} disabled={loading}>
              <LinearGradient
                colors={['#FF6B35', '#9B59B6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.loginBtn}
              >
                <Ionicons name="bicycle" size={20} color="#fff" />
                <Text style={styles.loginBtnText}>
                  {loading ? 'Setting up...' : 'Start Delivering →'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.terms}>
              By continuing, you agree to Loom's Partner Terms & Privacy Policy
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  backBtn: { position: 'absolute', top: 16, left: 16, zIndex: 10, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center' },
  hero: { paddingTop: 56, paddingBottom: 36, alignItems: 'center', paddingHorizontal: 24 },
  logo: { width: 52, height: 52, marginBottom: 12 },
  partnerBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 16, paddingVertical: 6, borderRadius: RAD.pill, marginBottom: 14 },
  partnerBadgeText: { color: '#fff', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#fff', fontSize: 30, fontWeight: '900', marginBottom: 6 },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 14 },
  benefitsRow: { flexDirection: 'row', marginHorizontal: 16, marginTop: 20, marginBottom: 8, gap: 10 },
  benefitCard: { flex: 1, backgroundColor: COLORS.surface, borderRadius: RAD.lg, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border },
  benefitIcon: { fontSize: 24, marginBottom: 6 },
  benefitLabel: { color: COLORS.white, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  form: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },
  formTitle: { color: COLORS.white, fontSize: 18, fontWeight: '700', marginBottom: 16 },
  label: { color: COLORS.gray, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: COLORS.surface2, borderRadius: RAD.md, paddingHorizontal: 14, paddingVertical: 14, color: COLORS.white, fontSize: 15, borderWidth: 1, borderColor: COLORS.border, marginBottom: 16 },
  loginBtn: { borderRadius: RAD.pill, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 8 },
  loginBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  terms: { color: COLORS.darkGray, fontSize: 11, textAlign: 'center', marginTop: 16, lineHeight: 16 },
});
