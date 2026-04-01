import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { COLORS, RAD } from '../../utils/theme';
import { api } from '../../utils/api';

const TIME_SLOTS = [
  '8:00 AM – 10:00 AM',
  '10:00 AM – 12:00 PM',
  '12:00 PM – 2:00 PM',
  '2:00 PM – 4:00 PM',
  '4:00 PM – 6:00 PM',
  '6:00 PM – 8:00 PM',
];

const getDates = () => {
  const dates = [];
  const days = ['Today', 'Tomorrow'];
  for (let i = 0; i < 3; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    dates.push({
      label: days[i] || d.toLocaleDateString('en-IN', { weekday: 'short' }),
      full: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
    });
  }
  return dates;
};

export default function ServiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [service, setService] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [selectedDate, setSelectedDate] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const dates = getDates();

  useEffect(() => {
    api.get(`/api/services/${id}`)
      .then(data => setService(data))
      .catch(() => {})
      .finally(() => setLoading(false));

    AsyncStorage.getItem('@loom_profile').then(p => {
      if (p) {
        const { name: n, phone: ph } = JSON.parse(p);
        setName(n || '');
        setPhone(ph || '');
      }
    });
  }, [id]);

  const handleBook = async () => {
    if (!selectedSlot) { Alert.alert('Select Time', 'Please choose a time slot.'); return; }
    if (!name.trim()) { Alert.alert('Your Name', 'Please enter your name.'); return; }
    if (!phone.trim()) { Alert.alert('Phone Number', 'Please enter your phone number.'); return; }
    if (!address.trim()) { Alert.alert('Address', 'Please enter your address.'); return; }

    setBooking(true);
    try {
      const result = await api.post('/api/bookings', {
        user_name: name.trim(),
        user_phone: phone.trim(),
        address: address.trim(),
        service_id: service.id,
        service_name: service.name,
        service_emoji: service.emoji,
        category: service.category,
        price: service.price,
        time_slot: selectedSlot,
        date: dates[selectedDate].label,
      });

      const existing = await AsyncStorage.getItem('@loom_bookings');
      const bookings = existing ? JSON.parse(existing) : [];
      bookings.push(result);
      await AsyncStorage.setItem('@loom_bookings', JSON.stringify(bookings));

      router.replace(`/track/b_${result.id}`);
    } catch (e) {
      Alert.alert('Booking Failed', 'Please try again.');
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ActivityIndicator color={COLORS.orange} size="large" style={{ marginTop: 80 }} />
      </SafeAreaView>
    );
  }

  if (!service) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <TouchableOpacity testID="back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.white} />
        </TouchableOpacity>
        <View style={styles.center}><Text style={styles.errorText}>Service not found</Text></View>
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
          <Text style={styles.headerTitle}>Service Details</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
          {/* Service Hero */}
          <LinearGradient colors={['#FF6B3515', '#9B59B615']} style={styles.heroCard}>
            <View style={styles.heroIconWrap}>
              <Text style={styles.heroEmoji}>{service.emoji}</Text>
            </View>
            <View style={styles.heroInfo}>
              <Text style={styles.heroName}>{service.name}</Text>
              <Text style={styles.heroCategory}>{service.category.replace(/-/g, ' ')}</Text>
              <View style={styles.heroMeta}>
                <View style={styles.metaPill}>
                  <Text style={styles.metaText}>⭐ {service.rating}</Text>
                </View>
                <View style={styles.metaPill}>
                  <Text style={styles.metaText}>⏱ {service.duration}</Text>
                </View>
              </View>
            </View>
            <View style={styles.priceWrap}>
              <Text style={styles.priceLabel}>Starts at</Text>
              <Text style={styles.price}>₹{service.price}</Text>
            </View>
          </LinearGradient>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About this Service</Text>
            <Text style={styles.desc}>{service.description}</Text>
          </View>

          {/* Includes */}
          <View style={styles.includesRow}>
            {['Verified Pro', 'Insured Work', 'On-time Service'].map(tag => (
              <View key={tag} style={styles.includeTag}>
                <Ionicons name="checkmark-circle" size={14} color={COLORS.green} />
                <Text style={styles.includeText}>{tag}</Text>
              </View>
            ))}
          </View>

          {/* Date Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Date</Text>
            <View style={styles.datesRow}>
              {dates.map((d, i) => (
                <TouchableOpacity
                  key={i}
                  testID={`date-${i}`}
                  style={[styles.dateCard, selectedDate === i && styles.dateCardActive]}
                  onPress={() => setSelectedDate(i)}
                >
                  {selectedDate === i ? (
                    <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.dateGrad}>
                      <Text style={styles.dateLabelActive}>{d.label}</Text>
                      <Text style={styles.dateFullActive}>{d.full}</Text>
                    </LinearGradient>
                  ) : (
                    <>
                      <Text style={styles.dateLabel}>{d.label}</Text>
                      <Text style={styles.dateFull}>{d.full}</Text>
                    </>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Time Slots */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select Time Slot</Text>
            <View style={styles.slotsGrid}>
              {TIME_SLOTS.map(slot => (
                <TouchableOpacity
                  key={slot}
                  testID={`slot-${slot}`}
                  style={[styles.slotCard, selectedSlot === slot && styles.slotActive]}
                  onPress={() => setSelectedSlot(slot)}
                >
                  <Text style={[styles.slotText, selectedSlot === slot && styles.slotTextActive]}>{slot}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Your Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Details</Text>
            <TextInput
              testID="booking-name"
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor={COLORS.darkGray}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              testID="booking-phone"
              style={styles.input}
              placeholder="Phone Number"
              placeholderTextColor={COLORS.darkGray}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <TextInput
              testID="booking-address"
              style={[styles.input, styles.addressInput]}
              placeholder="Full Address (with flat/building name)"
              placeholderTextColor={COLORS.darkGray}
              value={address}
              onChangeText={setAddress}
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Book Button */}
          <TouchableOpacity testID="book-now-btn" onPress={handleBook} disabled={booking}>
            <LinearGradient colors={['#FF6B35', '#9B59B6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.bookBtn}>
              {booking ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="calendar-outline" size={18} color="#fff" />
                  <Text style={styles.bookBtnText}>Book Now · ₹{service.price}</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: COLORS.white, fontSize: 17, fontWeight: '700' },
  heroCard: { borderRadius: RAD.xl, padding: 20, flexDirection: 'row', alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  heroIconWrap: { width: 68, height: 68, borderRadius: 34, backgroundColor: COLORS.surface2, alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  heroEmoji: { fontSize: 36 },
  heroInfo: { flex: 1 },
  heroName: { color: COLORS.white, fontSize: 18, fontWeight: '800' },
  heroCategory: { color: COLORS.gray, fontSize: 12, marginTop: 3, textTransform: 'capitalize' },
  heroMeta: { flexDirection: 'row', gap: 8, marginTop: 8 },
  metaPill: { backgroundColor: COLORS.surface2, paddingHorizontal: 10, paddingVertical: 4, borderRadius: RAD.pill },
  metaText: { color: COLORS.white, fontSize: 12 },
  priceWrap: { alignItems: 'flex-end' },
  priceLabel: { color: COLORS.gray, fontSize: 11 },
  price: { color: COLORS.orange, fontSize: 22, fontWeight: '900' },
  section: { marginBottom: 24 },
  sectionTitle: { color: COLORS.white, fontSize: 16, fontWeight: '700', marginBottom: 12 },
  desc: { color: COLORS.gray, fontSize: 14, lineHeight: 22 },
  includesRow: { flexDirection: 'row', gap: 10, marginBottom: 24, flexWrap: 'wrap' },
  includeTag: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface, borderRadius: RAD.pill, paddingHorizontal: 12, paddingVertical: 6, gap: 6, borderWidth: 1, borderColor: COLORS.border },
  includeText: { color: COLORS.white, fontSize: 12 },
  datesRow: { flexDirection: 'row', gap: 10 },
  dateCard: { flex: 1, borderRadius: RAD.lg, overflow: 'hidden', padding: 14, alignItems: 'center', backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  dateCardActive: { borderColor: 'transparent', padding: 0 },
  dateGrad: { width: '100%', padding: 14, alignItems: 'center' },
  dateLabel: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  dateFull: { color: COLORS.gray, fontSize: 11, marginTop: 3 },
  dateLabelActive: { color: '#fff', fontSize: 13, fontWeight: '700' },
  dateFullActive: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 3 },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  slotCard: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: RAD.md, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  slotActive: { borderColor: COLORS.orange, backgroundColor: COLORS.orange + '20' },
  slotText: { color: COLORS.gray, fontSize: 12 },
  slotTextActive: { color: COLORS.orange, fontWeight: '700' },
  input: { backgroundColor: COLORS.surface2, borderRadius: RAD.md, paddingHorizontal: 14, paddingVertical: 14, color: COLORS.white, fontSize: 15, borderWidth: 1, borderColor: COLORS.border, marginBottom: 12 },
  addressInput: { height: 88, textAlignVertical: 'top', paddingTop: 14 },
  bookBtn: { borderRadius: RAD.pill, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  bookBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { color: COLORS.gray, fontSize: 16 },
});
