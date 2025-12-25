// File: app/(tabs)/profile.tsx
import { useAuth, useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from 'convex/react';
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { api } from '../../convex/_generated/api';
import { useTheme } from '../../contexts/ThemeContext';

// Baumann type descriptions
const BAUMANN_DESCRIPTIONS: Record<string, string> = {
  'OSPT': 'Oily, Sensitive, Pigmented, Tight',
  'OSPW': 'Oily, Sensitive, Pigmented, Wrinkle-prone',
  'OSNT': 'Oily, Sensitive, Non-pigmented, Tight',
  'OSNW': 'Oily, Sensitive, Non-pigmented, Wrinkle-prone',
  'ORPT': 'Oily, Resistant, Pigmented, Tight',
  'ORPW': 'Oily, Resistant, Pigmented, Wrinkle-prone',
  'ORNT': 'Oily, Resistant, Non-pigmented, Tight',
  'ORNW': 'Oily, Resistant, Non-pigmented, Wrinkle-prone',
  'DSPT': 'Dry, Sensitive, Pigmented, Tight',
  'DSPW': 'Dry, Sensitive, Pigmented, Wrinkle-prone',
  'DSNT': 'Dry, Sensitive, Non-pigmented, Tight',
  'DSNW': 'Dry, Sensitive, Non-pigmented, Wrinkle-prone',
  'DRPT': 'Dry, Resistant, Pigmented, Tight',
  'DRPW': 'Dry, Resistant, Pigmented, Wrinkle-prone',
  'DRNT': 'Dry, Resistant, Non-pigmented, Tight',
  'DRNW': 'Dry, Resistant, Non-pigmented, Wrinkle-prone',
};

// Fitzpatrick type descriptions
const FITZPATRICK_DESCRIPTIONS: Record<number, string> = {
  1: 'Type I - Very fair, always burns',
  2: 'Type II - Fair, usually burns',
  3: 'Type III - Medium, sometimes burns',
  4: 'Type IV - Olive, rarely burns',
  5: 'Type V - Brown, very rarely burns',
  6: 'Type VI - Dark brown/black, never burns',
};

export default function Profile() {
  const { signOut } = useAuth();
  const { user, isLoaded } = useUser();
  const { isDarkMode, toggleDarkMode, colors: themeColors, backgroundPresets, selectedPreset, setSelectedPreset } = useTheme();
  const colors = themeColors; // alias for convenience

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [showColorPicker, setShowColorPicker] = useState(false);

  // Get skin profile from Convex
  const skinProfile = useQuery(
    api.skinProfile.getSkinProfile,
    user?.id ? { userId: user.id } : 'skip'
  );


  const handleLogout = async () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoggingOut(true);
              await signOut();
              router.replace('/(auth)/login');
            } catch (err) {
              console.error('Logout error:', err);
              Alert.alert('Error', 'Failed to log out. Please try again.');
            } finally {
              setIsLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  const handleRetakeAssessment = () => {
    Alert.alert(
      'Retake Skin Assessment',
      'This will update your skin profile with new answers. Your previous data will be replaced.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Retake', onPress: () => router.push('/(auth)/onboarding') },
      ]
    );
  };

  // Helper function to convert URI to base64 data URL for Clerk upload
  const uriToBase64DataUrl = async (uri: string): Promise<string> => {
    const base64 = await readAsStringAsync(uri, {
      encoding: EncodingType.Base64,
    });
    return `data:image/jpeg;base64,${base64}`;
  };

  const handlePickImage = async () => {
    try {
      // Request permission
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please allow access to your photo library to upload a profile picture.');
        return;
      }

      // Launch image picker with base64 option
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        setIsUploadingImage(true);
        try {
          // Use base64 from picker if available, otherwise convert
          let base64DataUrl: string;
          if (result.assets[0].base64) {
            base64DataUrl = `data:image/jpeg;base64,${result.assets[0].base64}`;
          } else {
            base64DataUrl = await uriToBase64DataUrl(result.assets[0].uri);
          }
          // Upload to Clerk using base64 data URL
          await user?.setProfileImage({ file: base64DataUrl });
          Alert.alert('Success', 'Profile picture updated!');
        } catch (error) {
          console.error('Upload error:', error);
          Alert.alert('Error', 'Failed to upload profile picture. Please try again.');
        } finally {
          setIsUploadingImage(false);
        }
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to open image picker.');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please allow access to your camera to take a profile picture.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        setIsUploadingImage(true);
        try {
          // Use base64 from camera if available, otherwise convert
          let base64DataUrl: string;
          if (result.assets[0].base64) {
            base64DataUrl = `data:image/jpeg;base64,${result.assets[0].base64}`;
          } else {
            base64DataUrl = await uriToBase64DataUrl(result.assets[0].uri);
          }
          // Upload to Clerk using base64 data URL
          await user?.setProfileImage({ file: base64DataUrl });
          Alert.alert('Success', 'Profile picture updated!');
        } catch (error) {
          console.error('Upload error:', error);
          Alert.alert('Error', 'Failed to upload profile picture. Please try again.');
        } finally {
          setIsUploadingImage(false);
        }
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Error', 'Failed to open camera.');
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      'Update Profile Picture',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: handleTakePhoto },
        { text: 'Choose from Library', onPress: handlePickImage },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };


  if (!isLoaded) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    );
  }

  const userProfile = {
    name: user?.fullName || 'User Name',
    email: user?.primaryEmailAddress?.emailAddress || 'user@example.com',
    imageUrl: user?.imageUrl,
    memberSince: user?.createdAt
      ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : 'Recently',
  };

  // Get data from Convex skin profile or fallback to Clerk metadata
  const profileData = {
    baumannType: skinProfile?.baumannType || null,
    fitzpatrickType: skinProfile?.fitzpatrickType || null,
    location: skinProfile?.location || (user?.unsafeMetadata?.location as string) || 'Not set',
    age: skinProfile?.age || (user?.unsafeMetadata?.age as number) || null,
    skinConcerns: skinProfile?.skinConcerns || (user?.unsafeMetadata?.skinConcerns as string[]) || [],
    primaryGoals: skinProfile?.primaryGoals || [],
    productSensitivity: skinProfile?.productSensitivity || null,
    sunscreenUsage: skinProfile?.sunscreenUsage || null,
    dailyWaterIntake: skinProfile?.dailyWaterIntake || null,
    assessmentDate: skinProfile?.updatedAt
      ? new Date(skinProfile.updatedAt).toLocaleDateString()
      : null,
  };

  const hasCompletedAssessment = !!skinProfile;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.primary }]} contentContainerStyle={styles.content}>
      {/* Logo */}
      <Image
        source={require('../../assets/images/Sister-Skincare-Logo-1.png')}
        style={[styles.logo, isDarkMode && { tintColor: '#FFFFFF' }]}
        resizeMode="contain"
      />

      {/* Profile Header with Picture Upload */}
      <View style={styles.profileHeader}>
        <TouchableOpacity
          style={styles.avatarContainer}
          onPress={showImageOptions}
          disabled={isUploadingImage}
        >
          {isUploadingImage ? (
            <View style={styles.avatarLoading}>
              <ActivityIndicator size="large" color={colors.secondary} />
            </View>
          ) : userProfile.imageUrl ? (
            <Image source={{ uri: userProfile.imageUrl }} style={styles.avatarImage} />
          ) : (
            <Ionicons name="person-circle" size={100} color={colors.secondary} />
          )}
          <View style={styles.editBadge}>
            <Ionicons name="camera" size={16} color={colors.white} />
          </View>
        </TouchableOpacity>
        <Text style={[styles.profileName, { color: colors.secondary }]}>{userProfile.name}</Text>
        <Text style={[styles.profileEmail, { color: colors.gray }]}>{userProfile.email}</Text>
        <Text style={[styles.memberSince, { color: colors.gray }]}>Member since {userProfile.memberSince}</Text>
      </View>

      {/* Skin Assessment Card */}
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.cardHeader}>
          <Ionicons name="flask-outline" size={24} color={colors.accent1} />
          <Text style={[styles.cardTitle, { color: colors.secondary }]}>Skin Assessment</Text>
          {hasCompletedAssessment && (
            <View style={styles.completedBadge}>
              <Ionicons name="checkmark-circle" size={14} color={colors.green} />
            </View>
          )}
        </View>

        {hasCompletedAssessment ? (
          <>
            {/* Baumann Type */}
            {profileData.baumannType && (
              <View style={styles.skinTypeSection}>
                <Text style={[styles.skinTypeLabel, { color: colors.gray }]}>Baumann Skin Type</Text>
                <View style={styles.skinTypeBadge}>
                  <Text style={styles.skinTypeCode}>{profileData.baumannType}</Text>
                </View>
                <Text style={[styles.skinTypeDescription, { color: colors.secondary }]}>
                  {BAUMANN_DESCRIPTIONS[profileData.baumannType] || profileData.baumannType}
                </Text>
              </View>
            )}

            {/* Fitzpatrick Type */}
            {profileData.fitzpatrickType && (
              <View style={styles.fitzpatrickSection}>
                <Text style={[styles.skinTypeLabel, { color: colors.gray }]}>Fitzpatrick Phototype</Text>
                <Text style={[styles.fitzpatrickText, { color: colors.secondary }]}>
                  {FITZPATRICK_DESCRIPTIONS[profileData.fitzpatrickType] || `Type ${profileData.fitzpatrickType}`}
                </Text>
              </View>
            )}

            <ProfileItem label="Location" value={profileData.location} labelColor={colors.gray} valueColor={colors.secondary} />
            {profileData.age && <ProfileItem label="Age" value={profileData.age.toString()} labelColor={colors.gray} valueColor={colors.secondary} />}
            {profileData.sunscreenUsage && (
              <ProfileItem label="Sunscreen Usage" value={formatValue(profileData.sunscreenUsage, 'sunscreen')} labelColor={colors.gray} valueColor={colors.secondary} />
            )}
            {profileData.dailyWaterIntake && (
              <ProfileItem label="Water Intake" value={formatValue(profileData.dailyWaterIntake, 'water')} labelColor={colors.gray} valueColor={colors.secondary} />
            )}

            {/* Skin Concerns */}
            {profileData.skinConcerns.length > 0 && (
              <View style={styles.concernsSection}>
                <Text style={[styles.concernsLabel, { color: colors.gray }]}>Skin Concerns:</Text>
                <View style={styles.concernsContainer}>
                  {profileData.skinConcerns.map((concern, index) => (
                    <View key={index} style={styles.concernBadge}>
                      <Text style={[styles.concernText, { color: colors.secondary }]}>{concern}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Primary Goals */}
            {profileData.primaryGoals.length > 0 && (
              <View style={styles.concernsSection}>
                <Text style={[styles.concernsLabel, { color: colors.gray }]}>Primary Goals:</Text>
                <View style={styles.concernsContainer}>
                  {profileData.primaryGoals.map((goal, index) => (
                    <View key={index} style={[styles.concernBadge, styles.goalBadge]}>
                      <Text style={[styles.goalText, { color: colors.secondary }]}>{goal}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {profileData.assessmentDate && (
              <Text style={[styles.assessmentDate, { color: colors.gray }]}>
                Last updated: {profileData.assessmentDate}
              </Text>
            )}
          </>
        ) : (
          <View style={styles.noAssessment}>
            <Ionicons name="clipboard-outline" size={48} color={colors.gray} />
            <Text style={[styles.noAssessmentText, { color: colors.gray }]}>
              Complete your skin assessment to get personalized recommendations
            </Text>
          </View>
        )}

        <TouchableOpacity style={styles.actionButton} onPress={handleRetakeAssessment}>
          <Text style={[styles.actionButtonText, { color: colors.accent1 }]}>
            {hasCompletedAssessment ? 'Retake Assessment' : 'Start Assessment'}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={colors.accent1} />
        </TouchableOpacity>
      </View>

      {/* Goals Card */}
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.cardHeader}>
          <Ionicons name="flag-outline" size={24} color={colors.accent2} />
          <Text style={[styles.cardTitle, { color: colors.secondary }]}>Daily Goals</Text>
        </View>
        <ProfileItem label="Water Intake Goal" value="8 glasses/day" icon="water" labelColor={colors.gray} valueColor={colors.secondary} iconColor={colors.gray} />
        <ProfileItem label="Sleep Goal" value="8 hours/night" icon="moon" labelColor={colors.gray} valueColor={colors.secondary} iconColor={colors.gray} />
        <ProfileItem label="Veggies & Fruits Goal" value="5 servings/day" icon="nutrition" labelColor={colors.gray} valueColor={colors.secondary} iconColor={colors.gray} />
        <Text style={[styles.goalHint, { color: colors.gray }]}>Long press on dashboard cards to edit goals</Text>
      </View>

      {/* Appearance Card */}
      <View style={[styles.card, { backgroundColor: colors.card }]}>
        <View style={styles.cardHeader}>
          <Ionicons name="color-palette-outline" size={24} color={colors.accent3} />
          <Text style={[styles.cardTitle, { color: colors.secondary }]}>Appearance</Text>
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingLeft}>
            <Ionicons name="moon-outline" size={20} color={colors.secondary} />
            <Text style={[styles.settingLabel, { color: colors.secondary }]}>Dark Mode</Text>
          </View>
          <Switch
            value={isDarkMode}
            onValueChange={toggleDarkMode}
            trackColor={{ false: colors.lightGray, true: colors.accent1 + '80' }}
            thumbColor={isDarkMode ? colors.accent1 : colors.gray}
          />
        </View>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => setShowColorPicker(true)}
        >
          <View style={styles.settingLeft}>
            <Ionicons name="brush-outline" size={20} color={colors.accent1} />
            <Text style={[styles.actionButtonText, { color: colors.accent1 }]}>Background Color</Text>
          </View>
          <View style={styles.colorPreviewRow}>
            <View style={[styles.colorPreviewSmall, { backgroundColor: backgroundPresets[selectedPreset][isDarkMode ? 'dark' : 'light'] }]} />
            <Ionicons name="arrow-forward" size={18} color={colors.accent1} />
          </View>
        </TouchableOpacity>
      </View>

      {/* Color Picker Modal */}
      <Modal
        visible={showColorPicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowColorPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.colorPickerModal, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.secondary }]}>Choose Background</Text>
              <TouchableOpacity onPress={() => setShowColorPicker(false)}>
                <Ionicons name="close" size={28} color={colors.secondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.colorGrid} showsVerticalScrollIndicator={false}>
              {backgroundPresets.map((preset, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.colorOption,
                    { backgroundColor: colors.lightGray + '50' },
                    selectedPreset === index && styles.colorOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedPreset(index);
                    setShowColorPicker(false);
                  }}
                >
                  <View style={styles.colorPreviewContainer}>
                    <View style={[styles.colorPreviewLarge, { backgroundColor: preset.light }]}>
                      <Ionicons name="sunny" size={16} color={colors.secondary} />
                    </View>
                    <View style={[styles.colorPreviewLarge, { backgroundColor: preset.dark }]}>
                      <Ionicons name="moon" size={16} color="#E1E0DC" />
                    </View>
                  </View>
                  <Text style={[styles.colorOptionName, { color: colors.secondary }]}>{preset.name}</Text>
                  {selectedPreset === index && (
                    <Ionicons name="checkmark-circle" size={24} color={colors.accent1} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Logout Button */}
      <TouchableOpacity
        style={[styles.logoutButton, isLoggingOut && styles.buttonDisabled]}
        onPress={handleLogout}
        disabled={isLoggingOut}
      >
        {isLoggingOut ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <Ionicons name="log-out-outline" size={20} color={colors.white} />
            <Text style={styles.logoutButtonText}>Log Out</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

// Water intake friendly labels
const WATER_INTAKE_LABELS: Record<string, string> = {
  'excellent': 'Excellent (8+ glasses/day)',
  'good': 'Good (6-8 glasses/day)',
  'fair': 'Fair (4-6 glasses/day)',
  'poor': 'Needs Improvement (< 4 glasses/day)',
};

// Sunscreen usage friendly labels
const SUNSCREEN_LABELS: Record<string, string> = {
  'daily': 'Daily',
  'most-days': 'Most Days',
  'only-outdoors': 'Only When Outdoors',
  'rarely': 'Rarely',
  'never': 'Never',
};

// Helper to format values for display
const formatValue = (value: string, type?: 'water' | 'sunscreen'): string => {
  if (type === 'water' && WATER_INTAKE_LABELS[value]) {
    return WATER_INTAKE_LABELS[value];
  }
  if (type === 'sunscreen' && SUNSCREEN_LABELS[value]) {
    return SUNSCREEN_LABELS[value];
  }
  return value
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Note: ProfileItem uses static colors from import since it's outside the component
import { colors as staticColors } from '../../constants/theme';

const ProfileItem = ({ label, value, icon, labelColor, valueColor, iconColor }: {
  label: string;
  value: string;
  icon?: any;
  labelColor?: string;
  valueColor?: string;
  iconColor?: string;
}) => (
  <View style={styles.profileItem}>
    <View style={styles.profileItemLeft}>
      {icon && <Ionicons name={icon} size={16} color={iconColor || staticColors.gray} style={{ marginRight: 6 }} />}
      <Text style={[styles.profileItemLabel, labelColor && { color: labelColor }]}>{label}</Text>
    </View>
    <Text style={[styles.profileItemValue, valueColor && { color: valueColor }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: staticColors.primary,
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  logo: {
    width: 200,
    height: 90,
    alignSelf: 'center',
    marginBottom: 24,
  },

  // Profile Header
  profileHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatarContainer: {
    marginBottom: 16,
    position: 'relative',
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: staticColors.secondary,
  },
  avatarLoading: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: staticColors.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: staticColors.secondary,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: staticColors.primary,
  },
  profileName: {
    fontSize: 26,
    fontWeight: '700',
    color: staticColors.secondary,
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 15,
    color: staticColors.gray,
    marginBottom: 8,
  },
  memberSince: {
    fontSize: 13,
    color: staticColors.gray,
    fontStyle: 'italic',
  },

  // Card
  card: {
    backgroundColor: staticColors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    shadowColor: staticColors.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: staticColors.lightGray,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: staticColors.secondary,
    flex: 1,
  },
  completedBadge: {
    backgroundColor: staticColors.green + '20',
    padding: 4,
    borderRadius: 12,
  },

  // Skin Type Section
  skinTypeSection: {
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: staticColors.lightGray + '50',
  },
  skinTypeLabel: {
    fontSize: 12,
    color: staticColors.gray,
    fontWeight: '500',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  skinTypeBadge: {
    backgroundColor: staticColors.accent1,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 8,
  },
  skinTypeCode: {
    fontSize: 24,
    fontWeight: '800',
    color: staticColors.white,
    letterSpacing: 2,
  },
  skinTypeDescription: {
    fontSize: 14,
    color: staticColors.secondary,
    textAlign: 'center',
  },
  fitzpatrickSection: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: staticColors.lightGray + '50',
  },
  fitzpatrickText: {
    fontSize: 14,
    color: staticColors.secondary,
    fontWeight: '500',
  },

  // No Assessment
  noAssessment: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  noAssessmentText: {
    fontSize: 14,
    color: staticColors.gray,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 20,
  },

  // Profile Item
  profileItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: staticColors.lightGray + '50',
  },
  profileItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileItemLabel: {
    fontSize: 15,
    color: staticColors.gray,
    fontWeight: '500',
  },
  profileItemValue: {
    fontSize: 15,
    color: staticColors.secondary,
    fontWeight: '600',
  },

  // Concerns
  concernsSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: staticColors.lightGray,
  },
  concernsLabel: {
    fontSize: 15,
    color: staticColors.gray,
    fontWeight: '500',
    marginBottom: 12,
  },
  concernsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  concernBadge: {
    backgroundColor: staticColors.accent2 + '20',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: staticColors.accent2 + '40',
  },
  concernText: {
    fontSize: 13,
    fontWeight: '600',
    color: staticColors.secondary,
  },
  goalBadge: {
    backgroundColor: staticColors.accent1 + '20',
    borderColor: staticColors.accent1 + '40',
  },
  goalText: {
    fontSize: 13,
    fontWeight: '600',
    color: staticColors.secondary,
  },

  // Assessment Date
  assessmentDate: {
    fontSize: 12,
    color: staticColors.gray,
    fontStyle: 'italic',
    marginTop: 16,
    textAlign: 'center',
  },

  // Goal Hint
  goalHint: {
    fontSize: 12,
    color: staticColors.gray,
    fontStyle: 'italic',
    marginTop: 12,
    textAlign: 'center',
  },

  // Action Button
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: staticColors.lightGray,
  },
  actionButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: staticColors.accent1,
  },

  // Settings
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: staticColors.lightGray + '50',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingLabel: {
    fontSize: 15,
    color: staticColors.secondary,
    fontWeight: '500',
  },

  // Logout Button
  logoutButton: {
    flexDirection: 'row',
    backgroundColor: staticColors.error,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 12,
    shadowColor: staticColors.error,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  logoutButtonText: {
    color: staticColors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.6,
  },

  // Color Picker Styles
  colorPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  colorPreviewSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: staticColors.lightGray,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  colorPickerModal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: 40,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: staticColors.lightGray,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  colorGrid: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  colorOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 16,
  },
  colorOptionSelected: {
    borderWidth: 2,
    borderColor: staticColors.accent1,
  },
  colorPreviewContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  colorPreviewLarge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: staticColors.lightGray,
  },
  colorOptionName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
});
