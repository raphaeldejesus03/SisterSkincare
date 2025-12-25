// File: app/(auth)/login.tsx
import { useSignIn } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { styles as globalStyles } from '../../constants/style';
import { colors } from '../../constants/theme';

export default function Login() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!isLoaded) return;

    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setIsLoading(true);
      
      // Attempt to sign in
      const signInAttempt = await signIn.create({
        identifier: email,
        password,
      });

      // If sign-in was successful, set the session active
      if (signInAttempt.status === 'complete') {
        await setActive({ session: signInAttempt.createdSessionId });
        
        // Check if user has completed onboarding
        // For now, redirect to dashboard
        router.replace('/(tabs)');
      } else {
        // Handle other sign-in statuses (2FA, etc.)
        Alert.alert('Error', 'Sign-in incomplete. Please check your credentials.');
      }
    } catch (err: any) {
      console.error('Sign-in error:', err);
      
      // Handle specific error messages
      if (err.errors && err.errors.length > 0) {
        Alert.alert('Login Failed', err.errors[0].message);
      } else {
        Alert.alert('Login Failed', 'Invalid email or password. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    router.push('/(auth)/forgot-password');
  };

  return (
    <ImageBackground 
      source={require('../../assets/images/loading.gif')} 
      style={styles.container}
      resizeMode="cover"
    >
      {/* Dark Overlay */}
      <View style={styles.overlay} />
      
      <KeyboardAvoidingView 
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={globalStyles.authScrollContent}>
          <View style={globalStyles.logoContainer}>
            <Image 
              source={require('../../assets/images/Sister-Skincare-Logo-1.png')} 
              style={styles.logo} 
              resizeMode="contain"
            />
          </View>
          
          <Image 
            source={require('../../assets/images/welcome-back.png')} 
            style={styles.titleImage}
            resizeMode="contain"
          />

          <View style={globalStyles.authForm}>
            <TextInput
              style={globalStyles.input}
              placeholder="Email"
              placeholderTextColor={colors.gray}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!isLoading}
            />
            
            <View style={globalStyles.passwordContainer}>
              <TextInput
                style={globalStyles.passwordInput}
                placeholder="Password"
                placeholderTextColor={colors.gray}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!isLoading}
              />
              <TouchableOpacity 
                style={globalStyles.passwordToggle}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Ionicons 
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'} 
                  size={20} 
                  color={colors.secondary} 
                />
              </TouchableOpacity>
            </View>

            <View style={globalStyles.forgotPassword}>
              <TouchableOpacity onPress={handleForgotPassword}>
                <Text style={globalStyles.forgotPasswordText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={[globalStyles.primaryButton, isLoading && globalStyles.buttonDisabled]} 
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={globalStyles.primaryButtonText}>Login</Text>
              )}
            </TouchableOpacity>

            <View style={globalStyles.dividerContainer}>
              <View style={globalStyles.divider} />
              <Text style={globalStyles.dividerText}>OR</Text>
              <View style={globalStyles.divider} />
            </View>

            <TouchableOpacity 
              style={globalStyles.secondaryButton}
              onPress={() => router.push('/(auth)/signup')}
              disabled={isLoading}
            >
              <Text style={globalStyles.secondaryButtonText}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.20)',
  },
  logo: {
    width: 350,
    height: 350,
    marginTop: -100,
  },
  titleImage: {
    width: 200,
    height: 40,
    alignSelf: 'center',
    marginBottom: 20,
    marginTop: -80,
  },
  flex: {
    flex: 1,
  },
});