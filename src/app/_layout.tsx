// Import only the weights we use, so the web build doesn't ship every font file.
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppShell } from '../shell/AppShell';
import { hydrate, hydrated } from '../state/app';
import { useStore } from '../state/emitter';
import { color } from '../theme/tokens';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Manrope_700Bold, Manrope_800ExtraBold });
  const ready = useStore(hydrated);
  useEffect(() => {
    hydrate();
  }, []);
  if (!fontsLoaded || !ready) return <View style={{ flex: 1, backgroundColor: color.poiseBlue }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AppShell>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.cloud }, animation: 'slide_from_right' }} />
      </AppShell>
    </SafeAreaProvider>
  );
}
