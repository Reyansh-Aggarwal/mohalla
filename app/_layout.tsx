import "../global.css";

import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Redirect, Stack, useSegments } from "expo-router";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";

import { fontMap } from "@/ui/fonts";
import { colors } from "@/ui/tokens";
import { RepositoryProvider } from "@/data";
import type { Repository } from "@/data";
import { isSupabaseConfigured, SupabaseRepository } from "@/data/supabase";
import { ConnectivityProvider } from "@/lib/connectivity";
import { OnboardingProvider, useOnboarding } from "@/features/onboarding";

// Build the data surface once for the app's life. When the Supabase env vars are
// present we use the live backend; otherwise `undefined` lets RepositoryProvider
// fall back to the seeded MockRepository, so the app always runs.
const repository: Repository | undefined = isSupabaseConfigured()
  ? new SupabaseRepository()
  : undefined;

// StatusBar's `backgroundColor` prop is Android-only and typed off the default
// export in this version; `style="dark"` gives dark glyphs on our whitewash
// surface, which is what we want on both platforms.

// Hold the native splash until fonts are ready — the app's first frame is
// already branded (Bricolage headlines), never a flash of system font.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout(): React.JSX.Element | null {
  const [fontsLoaded, fontError] = useFonts(fontMap);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Keep the splash up until fonts resolve (or fail — we still proceed so the
  // app is never stuck behind a font download).
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <RepositoryProvider repository={repository}>
          <ConnectivityProvider>
            <OnboardingProvider>
              <StatusBar style="dark" />
              <RootNavigator />
            </OnboardingProvider>
          </ConnectivityProvider>
        </RepositoryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * The app's stack + the first-run gate. On a cold start the onboarding session
 * is un-onboarded (in-memory), so any route outside `/onboarding` redirects
 * there; finishing or skipping flips the flag and lets the tabs through. Guard
 * is inside the Stack tree (under the provider) so `useSegments` is available.
 */
function RootNavigator(): React.JSX.Element {
  const { onboarded } = useOnboarding();
  const segments = useSegments();
  const onOnboarding = segments[0] === "onboarding";

  // Not onboarded and not already on the onboarding route → send them there.
  if (!onboarded && !onOnboarding) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.whitewash },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="onboarding" options={{ animation: "fade" }} />
      <Stack.Screen
        name="volunteer"
        options={{ presentation: "card", animation: "slide_from_right" }}
      />
      {/* Report and SOS rise as sheets (a quick, focused task); case
          detail pushes as a card (you're going deeper into one thing). */}
      <Stack.Screen
        name="report/index"
        options={{ presentation: "modal", animation: "slide_from_bottom" }}
      />
      <Stack.Screen
        name="sos"
        options={{ presentation: "modal", animation: "slide_from_bottom" }}
      />
      <Stack.Screen
        name="case/[id]"
        options={{ presentation: "card", animation: "slide_from_right" }}
      />
    </Stack>
  );
}
