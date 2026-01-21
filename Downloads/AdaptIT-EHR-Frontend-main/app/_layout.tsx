// app/_layout.tsx
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, usePathname, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useContext } from 'react';
import { View, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { ClinicDataProvider } from '@/context/ClinicDataContext';
import { UserProvider, UsersContext } from '@/context/UserContext';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={DefaultTheme}>
      <SafeAreaProvider>
        {/* ✅ Full-height root container (no global KeyboardAvoidingView) */}
        <View style={{ flex: 1 }}>
          <UserProvider>
            <ClinicDataProvider>
              <RootContent />
            </ClinicDataProvider>
          </UserProvider>

          <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
          {/* Mount toast host ONCE at root */}
          <Toast />
        </View>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

/** Separate component so we can safely read UsersContext inside its provider */
function RootContent() {
  const { user } = useContext(UsersContext);
  const segments = useSegments();
  const pathname = usePathname();
  const isAuthenticated = !!user;

  // Example for protecting routes (optional)
  const isProtectedRoute = pathname !== '/login' && segments.length > 0;

  // if (isProtectedRoute && !isAuthenticated) {
  //   return <Redirect href="/login" />;
  // }

  return (
    <Stack>
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="+not-found" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
