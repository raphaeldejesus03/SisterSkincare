// File: app/(auth)/splash.tsx
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Image, ImageBackground, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../../constants/theme';

export default function SplashScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 2000,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <ImageBackground 
      source={require('../../assets/images/texture-background.png')} 
      style={styles.container}
      resizeMode="cover"
    >
      <TouchableOpacity style={styles.touchable} onPress={() => router.replace('/(auth)/signup')}>
        <Animated.View style={[styles.logoContainer, { opacity: fadeAnim }]}>
          <Image 
            source={require('../../assets/images/Sister-Skincare-Logo-1.png')} 
            style={styles.logo}
            resizeMode="contain"
          />
        </Animated.View>
        <Animated.Text style={[styles.continueText, { opacity: fadeAnim }]}>
          Tap to continue
        </Animated.Text>
      </TouchableOpacity>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  touchable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 350,
    height: 350,
  },
  continueText: {
    color: colors.gray,
    fontSize: 16,
  },
});