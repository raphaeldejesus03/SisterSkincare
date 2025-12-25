// File: app/(auth)/forgot-password.tsx
import { useSignIn } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, ImageBackground, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { styles as globalStyles } from '../../constants/style';
import { colors } from '../../constants/theme';

export default function ForgotPassword() {
  const { signIn, isLoaded } = useSignIn();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<'email' | 'code' | 'password'>('email');

  const handleSendCode = async () => {
    if (!isLoaded) return;

    if (!email) {
      Alert.alert('Error', 'Please enter your email address');
      return;
    }

    try {
      setIsLoading(true);

      // Start the password reset process
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: email,
      });

      setStep('code');
      Alert.alert('Success', 'Verification code sent to your email');
    } catch (err: any) {
      console.error('Reset password error:', err);
      
      if (err.errors && err.errors.length > 0) {
        Alert.alert('Error', err.errors[0].message);
      } else {
        Alert.alert('Error', 'Failed to send verification code. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!isLoaded) return;

    if (!code || code.length !== 6) {
      Alert.alert('Error', 'Please enter the 6-digit verification code');
      return;
    }

    setStep('password');
  };

  const handleResetPassword = async () => {
    if (!isLoaded) return;

    if (!newPassword) {
      Alert.alert('Error', 'Please enter a new password');
      return;
    }

    if (newPassword.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }

    try {
      setIsLoading(true);

      // Attempt to reset the password
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code,
        password: newPassword,
      });

      if (result.status === 'complete') {
        Alert.alert(
          'Success',
          'Password reset successfully. Please log in with your new password.',
          [
            {
              text: 'OK',
              onPress: () => router.replace('/(auth)/login'),
            },
          ]
        );
      } else {
        Alert.alert('Error', 'Password reset incomplete. Please try again.');
      }
    } catch (err: any) {
      console.error('Reset password error:', err);
      
      if (err.errors && err.errors.length > 0) {
        Alert.alert('Error', err.errors[0].message);
      } else {
        Alert.alert('Error', 'Failed to reset password. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const renderEmailStep = () => (
    <>
      <View style={globalStyles.logoContainer}>
        <Ionicons name="lock-closed-outline" size={80} color={colors.secondary} />
      </View>

      <Text style={[globalStyles.onboardingTitle, { marginBottom: 10 }]}>
        Reset Password
      </Text>
      <Text style={[globalStyles.onboardingSubtitle, { marginBottom: 30 }]}>
        Enter your email address to receive a verification code
      </Text>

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

        <TouchableOpacity 
          style={[globalStyles.primaryButton, isLoading && globalStyles.buttonDisabled]} 
          onPress={handleSendCode}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={globalStyles.primaryButtonText}>Send Code</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={{ marginTop: 20, alignItems: 'center' }}
          onPress={() => router.back()}
          disabled={isLoading}
        >
          <Text style={globalStyles.loginLink}>Back to Login</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderCodeStep = () => (
    <>
      <View style={globalStyles.logoContainer}>
        <Ionicons name="mail-outline" size={80} color={colors.secondary} />
      </View>

      <Text style={[globalStyles.onboardingTitle, { marginBottom: 10 }]}>
        Enter Verification Code
      </Text>
      <Text style={[globalStyles.onboardingSubtitle, { marginBottom: 30 }]}>
        We sent a code to {email}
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
          onPress={handleVerifyCode}
          disabled={isLoading}
        >
          <Text style={globalStyles.primaryButtonText}>Verify Code</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={{ marginTop: 20, alignItems: 'center' }}
          onPress={handleSendCode}
          disabled={isLoading}
        >
          <Text style={globalStyles.loginLink}>Resend Code</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderPasswordStep = () => (
    <>
      <View style={globalStyles.logoContainer}>
        <Ionicons name="key-outline" size={80} color={colors.secondary} />
      </View>

      <Text style={[globalStyles.onboardingTitle, { marginBottom: 10 }]}>
        Create New Password
      </Text>
      <Text style={[globalStyles.onboardingSubtitle, { marginBottom: 30 }]}>
        Enter your new password
      </Text>

      <View style={globalStyles.authForm}>
        <View style={globalStyles.passwordContainer}>
          <TextInput
            style={globalStyles.passwordInput}
            placeholder="New Password"
            placeholderTextColor={colors.gray}
            value={newPassword}
            onChangeText={setNewPassword}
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

        <TouchableOpacity 
          style={[globalStyles.primaryButton, isLoading && globalStyles.buttonDisabled]} 
          onPress={handleResetPassword}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={globalStyles.primaryButtonText}>Reset Password</Text>
          )}
        </TouchableOpacity>
      </View>
    </>
  );

  return (
    <ImageBackground 
      source={require('../../assets/images/texture-background.png')} 
      style={styles.container}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      
      <KeyboardAvoidingView 
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={globalStyles.authScrollContent}>
          {step === 'email' && renderEmailStep()}
          {step === 'code' && renderCodeStep()}
          {step === 'password' && renderPasswordStep()}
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
  flex: {
    flex: 1,
  },
});