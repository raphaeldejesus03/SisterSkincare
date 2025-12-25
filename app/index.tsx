// File: app/index.tsx
import { useAuth } from '@clerk/clerk-expo';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { colors } from '../constants/theme';

export default function RootIndex() {
  const { isLoaded, isSignedIn } = useAuth();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Small delay to prevent flash
    const timer = setTimeout(() => setIsReady(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Show loading while Clerk is initializing
  if (!isLoaded || !isReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary }}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    );
  }

  // If user is signed in, check if they've completed onboarding
  if (isSignedIn) {
    // TODO: Check if onboarding is complete from user metadata
    // For now, redirect to dashboard
    return <Redirect href="/(tabs)" />;
  }

  // If not signed in, start with loading screen
  return <Redirect href="/(auth)/loading" />;
}