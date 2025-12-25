// File: app/(auth)/loading.tsx
import { useAuth } from '@clerk/clerk-expo';
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ImageBackground, StyleSheet, Text, View } from "react-native";

export default function LoadingScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          
          // After loading animation completes, check auth status
          setTimeout(() => {
            if (!isLoaded) {
              // Still loading Clerk, wait a bit more
              return;
            }
            
            if (isSignedIn) {
              // User is authenticated, go to dashboard
              router.replace("/(tabs)");
            } else {
              // User not authenticated, continue to splash
              router.replace("/(auth)/splash");
            }
          }, 500);
          
          return 100;
        }
        return prev + 2;
      });
    }, 50);

    return () => clearInterval(interval);
  }, [isLoaded, isSignedIn]);

  return (
    <ImageBackground 
      source={require('../../assets/images/loading.gif')} 
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.content}>
        <Text style={styles.progressText}>{progress}%</Text>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  progressText: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#ffffff",
  },
});