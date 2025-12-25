// File: app/(auth)/signup.tsx
import { useSignUp } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { styles as globalStyles } from '../../constants/style';
import { colors } from '../../constants/theme';

export default function Signup() {
  const { isLoaded, signUp, setActive } = useSignUp();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingVerification, setPendingVerification] = useState(false);
  const [code, setCode] = useState('');

  // Preload the GIF
  useEffect(() => {
    const preloadImage = async () => {
      try {
        await Image.prefetch(Image.resolveAssetSource(require('../../assets/images/loading.gif')).uri);
        setImageLoaded(true);
      } catch (error) {
        console.log('Error preloading image:', error);
        setImageLoaded(true);
      }
    };
    preloadImage();
  }, []);

  const handleSignup = async () => {
    if (!isLoaded) return;

    // Validation
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (formData.password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }

    try {
      setIsLoading(true);

      // Create the sign-up
      await signUp.create({
        emailAddress: formData.email,
        password: formData.password,
        firstName: formData.name.split(' ')[0],
        lastName: formData.name.split(' ').slice(1).join(' ') || '',
      });

      // Send email verification code
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });

      // Set pending verification to show code input
      setPendingVerification(true);
    } catch (err: any) {
      console.error('Sign-up error:', err);
      
      if (err.errors && err.errors.length > 0) {
        Alert.alert('Signup Failed', err.errors[0].message);
      } else {
        Alert.alert('Signup Failed', 'An error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!isLoaded || !signUp) return;

    try {
      setIsLoading(true);
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      Alert.alert('Success', 'A new verification code has been sent to your email.');
    } catch (err: any) {
      console.error('Resend error:', err);
      Alert.alert('Error', 'Failed to resend code. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmail = async () => {
    if (!isLoaded || !signUp) return;

    if (!code || code.length !== 6) {
      Alert.alert('Error', 'Please enter the 6-digit verification code');
      return;
    }

    try {
      setIsLoading(true);

      // Verify the email with the code
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code,
      });

      console.log('Verification status:', completeSignUp.status);

      // If verification was successful, set session active
      if (completeSignUp.status === 'complete') {
        console.log('Verification complete! Setting session...');
        console.log('Session ID:', completeSignUp.createdSessionId);
        
        await setActive({ session: completeSignUp.createdSessionId });
        
        console.log('Session set! Navigating to onboarding...');
        
        // Navigate to onboarding
        router.replace('/(auth)/onboarding');
      } else if (completeSignUp.status === 'missing_requirements') {
        // Check what's missing
        console.log('Missing requirements detected');
        console.log('Unverified fields:', (completeSignUp as any).unverifiedFields);
        console.log('Missing fields:', (completeSignUp as any).missingFields);
        
        Alert.alert(
          'Additional Information Required', 
          'Please check your Clerk dashboard settings. Some required fields may be missing (like username).'
        );
      } else {
        // Log the actual status to help debug
        console.log('Sign up not complete. Status:', completeSignUp.status);
        
        Alert.alert(
          'Verification Incomplete', 
          `Current status: ${completeSignUp.status}. Please try again or check your Clerk dashboard settings.`
        );
      }
    } catch (err: any) {
      console.error('Verification error:', err);
      console.error('Error details:', JSON.stringify(err, null, 2));
      
      if (err.errors && err.errors.length > 0) {
        const errorMessage = err.errors[0].message;
        const errorCode = err.errors[0].code;
        
        console.log('Error code:', errorCode);
        console.log('Error message:', errorMessage);
        
        // Handle specific error codes
        if (errorCode === 'form_code_incorrect') {
          Alert.alert('Invalid Code', 'The verification code is incorrect. Please try again.');
        } else if (errorCode === 'verification_expired') {
          Alert.alert('Code Expired', 'The verification code has expired. Please request a new one.');
        } else {
          Alert.alert('Verification Failed', errorMessage);
        }
      } else {
        Alert.alert('Verification Failed', 'Invalid verification code. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // If pending verification, show verification screen
  if (pendingVerification) {
    return (
      <View style={styles.container}>
        <ImageBackground 
          source={require('../../assets/images/texture-background.png')} 
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />
        
        {imageLoaded && (
          <ImageBackground 
            source={require('../../assets/images/loading.gif')} 
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
          />
        )}
        
        <View style={styles.overlay} />
        
        <KeyboardAvoidingView 
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView contentContainerStyle={globalStyles.authScrollContent}>
            <View style={globalStyles.logoContainer}>
              <Ionicons name="mail-outline" size={80} color={colors.secondary} />
            </View>

            <Text style={[globalStyles.onboardingTitle, { marginBottom: 10 }]}>
              Verify Your Email
            </Text>
            <Text style={[globalStyles.onboardingSubtitle, { marginBottom: 30 }]}>
              We sent a verification code to {formData.email}
            </Text>

            <View style={globalStyles.authForm}>
              <TextInput
                style={globalStyles.input}
                placeholder="Enter 6-digit code"
                placeholderTextColor={colors.gray}
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
                editable={!isLoading}
              />

              <TouchableOpacity 
                style={[globalStyles.primaryButton, isLoading && globalStyles.buttonDisabled]} 
                onPress={handleVerifyEmail}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={globalStyles.primaryButtonText}>Verify Email</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity 
                style={{ marginTop: 20, alignItems: 'center' }}
                onPress={handleResendCode}
                disabled={isLoading}
              >
                <Text style={globalStyles.loginLink}>Resend Code</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={{ marginTop: 10, alignItems: 'center' }}
                onPress={() => setPendingVerification(false)}
                disabled={isLoading}
              >
                <Text style={[globalStyles.loginPromptText, { textDecorationLine: 'underline' }]}>
                  Go Back
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Fallback textured background */}
      <ImageBackground 
        source={require('../../assets/images/texture-background.png')} 
        style={StyleSheet.absoluteFillObject}
        resizeMode="cover"
      />
      
      {/* GIF overlay (only shows when loaded) */}
      {imageLoaded && (
        <ImageBackground 
          source={require('../../assets/images/loading.gif')} 
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />
      )}
      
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
            source={require('../../assets/images/create-an-account.png')} 
            style={styles.titleImage}
            resizeMode="contain"
          />

          <View style={globalStyles.authForm}>
            <TextInput
              style={globalStyles.input}
              placeholder="Full Name"
              placeholderTextColor={colors.gray}
              value={formData.name}
              onChangeText={(text) => setFormData({...formData, name: text})}
              editable={!isLoading}
            />
            
            <TextInput
              style={globalStyles.input}
              placeholder="Email"
              placeholderTextColor={colors.gray}
              value={formData.email}
              onChangeText={(text) => setFormData({...formData, email: text})}
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!isLoading}
            />
            
            <View style={globalStyles.passwordContainer}>
              <TextInput
                style={globalStyles.passwordInput}
                placeholder="Password"
                placeholderTextColor={colors.gray}
                value={formData.password}
                onChangeText={(text) => setFormData({...formData, password: text})}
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
            
            <TextInput
              style={globalStyles.input}
              placeholder="Confirm Password"
              placeholderTextColor={colors.gray}
              value={formData.confirmPassword}
              onChangeText={(text) => setFormData({...formData, confirmPassword: text})}
              secureTextEntry={!showPassword}
              editable={!isLoading}
            />

            <TouchableOpacity 
              style={[globalStyles.primaryButton, isLoading && globalStyles.buttonDisabled]} 
              onPress={handleSignup}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={globalStyles.primaryButtonText}>Continue</Text>
              )}
            </TouchableOpacity>

            <View style={globalStyles.loginPrompt}>
              <Text style={globalStyles.loginPromptText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/login')} disabled={isLoading}>
                <Text style={globalStyles.loginLink}>Login</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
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