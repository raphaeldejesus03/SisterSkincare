import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ImageBackground, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { styles } from '../../constants/style';
import { colors } from '../../constants/theme';

export default function PreCamera() {
  const handleContinue = () => {
    router.push('/(auth)/camera-capture');
  };

  const handleBack = () => {
    router.replace('/(auth)/onboarding');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.primary }]}>
      <ImageBackground 
        source={require('../../assets/images/texture-background.png')} 
        style={styles.background}
        resizeMode="cover"
      >
        <ScrollView 
          contentContainerStyle={{flexGrow: 1}}
          style={{backgroundColor: 'transparent'}}
        >
          {/* Back Button - matching onboarding position */}
          <View style={localStyles.backButtonContainer}>
            <TouchableOpacity style={localStyles.backButton} onPress={handleBack}>
              <Ionicons name="chevron-back" size={24} color={colors.secondary} />
            </TouchableOpacity>
            <View  />
          </View>

          <View style={{ flex: 0, justifyContent: 'center', paddingHorizontal: 20 }}>
            <Ionicons 
              name="camera" 
              size={80} 
              color={colors.secondary} 
              style={{ alignSelf: 'center', marginBottom: 32 }}
            />
            
            <Text style={styles.onboardingTitle}>
              {"Now we're going to take some pictures"}
            </Text>
            
            <Text style={[styles.onboardingSubtitle, { marginTop: 16, lineHeight: 24, fontWeight: 600}]}>
              {"We'll guide you through capturing 5 photos to assess your skin:"}
            </Text>
            
            <View style={{ marginTop: 24, gap: 12 }}>
              <PhotoStep icon="arrow-back" text="Left profile" />
              <PhotoStep icon="ellipse" text="Center (facing forward)" />
              <PhotoStep icon="arrow-forward" text="Right profile" />
              <PhotoStep icon="arrow-back" text="Left 45° angle" />
              <PhotoStep icon="arrow-forward" text="Right 45° angle" />
            </View>
            
            <Text style={[styles.onboardingSubtitle, { marginTop: 24, fontSize: 14, fontWeight: 400}]}>
              {"Make sure you're in a well-lit area for the best results."}
            </Text>
          </View>
        </ScrollView>
      </ImageBackground>

      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={handleContinue}
        >
          <Text style={styles.primaryButtonText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function PhotoStep({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Ionicons name={icon} size={24} color={colors.secondary} />
      <Text style={localStyles.boldText}>{text}</Text>
    </View>
  );
}

const localStyles = StyleSheet.create({
  backButtonContainer: {
    paddingVertical: 20,
    backgroundColor: 'transparent',
  },
  backButton: {
    width: 40,
  },

  boldText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
});