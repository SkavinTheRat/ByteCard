import { useEffect } from 'react';
import { PixelRatio, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular';
import { JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono/700Bold';
import { useSettingsStore } from '@/store/settingsStore';
import { useTheme, useThemeStore } from '@/theme';
import { ToastHost } from '@/components/ToastHost';
import { useReminderSync } from '@/hooks/useReminderSync';
import { ErrorBoundary } from '@/components/ErrorBoundary';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsReady, fontFailed] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    JetBrainsMono_400Regular,
    JetBrainsMono_700Bold,
    PirataOne_400Regular: require('../assets/fonts/PirataOne-Regular.ttf'),
  });
  const initialize = useSettingsStore((state) => state.initialize);
  const initializeTheme = useThemeStore((state) => state.initialize);
  const themeReady = useThemeStore((state) => state.ready);
  const { colors } = useTheme();
  const ready = useSettingsStore((state) => state.ready);
  const onboarded = useSettingsStore((state) => state.onboarded);
  const initializationError = useSettingsStore((state) => state.error);
  const router = useRouter();
  const segments = useSegments();
  useReminderSync();

  useEffect(() => {
    void initialize().then(() => initializeTheme());
  }, [initialize, initializeTheme]);

  useEffect(() => {
    console.info(`[ByteCard] 字体缩放 ${PixelRatio.getFontScale().toFixed(2)}`);
  }, []);

  useEffect(() => {
    if (fontFailed) {
      console.warn('字体加载失败，继续使用系统字体');
    }
    if (
      (fontsReady || fontFailed) &&
      (ready || Boolean(initializationError)) &&
      themeReady
    ) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontFailed, fontsReady, initializationError, ready, themeReady]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    const inOnboarding = segments[0] === 'onboarding';
    if (!onboarded && !inOnboarding) {
      router.replace('/onboarding');
    } else if (onboarded && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [onboarded, ready, router, segments]);

  if (!(fontsReady || fontFailed)) {
    return <View style={[styles.splash, { backgroundColor: colors.bg }]} />;
  }

  return (
    <GestureHandlerRootView style={[styles.root, { backgroundColor: colors.bg }]}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <StatusBar hidden />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              animation: 'fade',
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="onboarding"
              options={{ animation: 'fade', gestureEnabled: false }}
            />
            <Stack.Screen
              name="study"
              options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
            />
            <Stack.Screen
              name="ai-card"
              options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
            />
            <Stack.Screen name="ai-cards" />
            <Stack.Screen name="bookmarks" />
            <Stack.Screen name="deck-update" />
            <Stack.Screen name="tag-order" />
          </Stack>
          <ToastHost />
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  splash: { flex: 1 },
});
