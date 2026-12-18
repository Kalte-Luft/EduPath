import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/features/session';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Jakarta: require('../../assets/fonts/PlusJakartaSans-400.ttf'),
    JakartaMedium: require('../../assets/fonts/PlusJakartaSans-500.ttf'),
    JakartaSemi: require('../../assets/fonts/PlusJakartaSans-600.ttf'),
    JakartaBold: require('../../assets/fonts/PlusJakartaSans-700.ttf'),
    JakartaHeavy: require('../../assets/fonts/PlusJakartaSans-800.ttf'),
    InterMedium: require('../../assets/fonts/Inter-500.ttf'),
    InterSemi: require('../../assets/fonts/Inter-600.ttf'),
    InterBold: require('../../assets/fonts/Inter-700.ttf'),
  });
  if (!loaded && !error) return null;
  return <AuthProvider>
    <StatusBar style="dark" />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#f9f9ff' } }} />
  </AuthProvider>;
}
