import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CartProvider } from '../context/CartContext';

export default function RootLayout() {
  return (
    <CartProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#0A0A0F' } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="grocery/[category]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="product/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="services/[category]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="service-detail/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="checkout" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="track/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="partner-login" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="(partner)" options={{ animation: 'fade' }} />
      </Stack>
    </CartProvider>
  );
}
