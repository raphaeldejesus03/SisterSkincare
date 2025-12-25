// File: app/(auth)/onboarding.tsx
// Expanded onboarding questionnaire based on validated dermatology instruments
//
// Scholarly References:
// - Baumann L. (2008) - The Baumann Skin Type Indicator (validated 16-type classification)
// - Fitzpatrick TB (1988) - Sun-reactive skin types I-VI
// - Finlay AY & Khan GK (1994) - Dermatology Life Quality Index (DLQI)
// - Le Fur I et al. (2001) - Circadian rhythms of skin surface properties
// - Matsui MS et al. (2016) - Biological rhythms in the skin

import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useMutation } from 'convex/react';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ImageBackground, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { api } from '../../convex/_generated/api';
import { styles } from '../../constants/style';
import { colors } from '../../constants/theme';

// Mapbox API key - uses Mapbox Geocoding API for city search
const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN || '';

interface CityPrediction {
  id: string;
  place_name: string;
  text: string;
}

// Question options based on validated instruments
const GENDER_OPTIONS = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'non-binary', label: 'Non-binary' },
  { value: 'prefer-not-to-say', label: 'Prefer not to say' },
];

// Baumann BSTI - Skin feel after washing
const SKIN_FEEL_OPTIONS = [
  { value: 'very-dry', label: 'Very rough, flaky, or tight' },
  { value: 'smooth', label: 'Smooth with no shine' },
  { value: 'slightly-shiny', label: 'Slightly shiny on T-zone' },
  { value: 'shiny-all-over', label: 'Shiny all over' },
];

// Circadian rhythm indicator - Oiliness timing
const OILINESS_TIME_OPTIONS = [
  { value: 'morning', label: 'Early morning (upon waking)' },
  { value: 'midday', label: 'Late morning/midday' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'rarely', label: 'Rarely/never oily' },
  { value: 'all-day', label: 'Oily throughout the day' },
];

// Pore size options
const PORE_SIZE_OPTIONS = [
  { value: 'small', label: 'Small/barely visible' },
  { value: 'medium', label: 'Medium' },
  { value: 'large', label: 'Large/visible' },
  { value: 'varies', label: 'Varies by area' },
];

// Sensitivity options
const SENSITIVITY_OPTIONS = [
  { value: 'never', label: 'Never' },
  { value: 'rarely', label: 'Rarely' },
  { value: 'sometimes', label: 'Sometimes' },
  { value: 'often', label: 'Often' },
  { value: 'always', label: 'Always' },
];

// Diagnosed conditions (multi-select)
const DIAGNOSED_CONDITIONS = [
  'Acne', 'Rosacea', 'Eczema', 'Psoriasis',
  'Contact Dermatitis', 'Melasma', 'Seborrheic Dermatitis', 'None'
];

// Fitzpatrick - Natural skin color
const SKIN_COLOR_OPTIONS = [
  { value: 'very-fair', label: 'Very fair/pale' },
  { value: 'fair', label: 'Fair' },
  { value: 'medium', label: 'Medium/olive' },
  { value: 'tan', label: 'Tan/brown' },
  { value: 'dark-brown', label: 'Dark brown' },
  { value: 'very-dark', label: 'Very dark' },
];

// Fitzpatrick - Sun reaction
const SUN_REACTION_OPTIONS = [
  { value: 'always-burns', label: 'Always burns, never tans' },
  { value: 'usually-burns', label: 'Usually burns, tans minimally' },
  { value: 'sometimes-burns', label: 'Sometimes burns, tans gradually' },
  { value: 'rarely-burns', label: 'Rarely burns, tans easily' },
  { value: 'very-rarely-burns', label: 'Very rarely burns, tans darkly' },
  { value: 'never-burns', label: 'Never burns' },
];

// Post-inflammatory pigmentation
const PIGMENTATION_OPTIONS = [
  { value: 'never', label: 'Never' },
  { value: 'rarely', label: 'Rarely' },
  { value: 'sometimes', label: 'Sometimes' },
  { value: 'often', label: 'Often' },
  { value: 'always', label: 'Always' },
];

// Expanded skin concerns
const SKIN_CONCERNS = [
  'Acne', 'Dark Spots', 'Fine Lines', 'Wrinkles', 'Uneven Tone',
  'Dehydration', 'Large Pores', 'Redness', 'Dullness', 'Texture'
];

// Primary skin goals (select up to 3)
const SKIN_GOALS = [
  'Anti-aging', 'Acne Control', 'Hydration', 'Brightening',
  'Pore Minimization', 'Redness Control', 'Dark Spot Treatment',
  'Texture Improvement', 'Oil Control', 'General Maintenance'
];

// Sunscreen usage
const SUNSCREEN_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'most-days', label: 'Most days' },
  { value: 'only-outdoors', label: 'Only when outdoors' },
  { value: 'rarely', label: 'Rarely' },
  { value: 'never', label: 'Never' },
];

// Water intake
const WATER_INTAKE_OPTIONS = [
  { value: 'excellent', label: 'Excellent (8+ glasses)' },
  { value: 'good', label: 'Good (5-7 glasses)' },
  { value: 'fair', label: 'Fair (3-4 glasses)' },
  { value: 'poor', label: 'Poor (<3 glasses)' },
];

const TOTAL_STEPS = 16;

export default function Onboarding() {
  const { user } = useUser();
  const saveSkinProfile = useMutation(api.skinProfile.saveSkinProfile);

  const [step, setStep] = useState(1);
  const [imagesLoaded, setImagesLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Form state
  const [location, setLocation] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [cityPredictions, setCityPredictions] = useState<CityPrediction[]>([]);
  const [isSearchingCities, setIsSearchingCities] = useState(false);

  // Birthday state (replaces age input)
  const [birthDate, setBirthDate] = useState<Date>(new Date(2000, 0, 1));
  const [showDatePicker, setShowDatePicker] = useState(Platform.OS === 'ios');

  // Other form fields
  const [gender, setGender] = useState('');
  const [skinFeelAfterWashing, setSkinFeelAfterWashing] = useState('');
  const [oilinessTime, setOilinessTime] = useState('');
  const [poreSize, setPoreSize] = useState('');
  const [productSensitivity, setProductSensitivity] = useState('');
  const [diagnosedConditions, setDiagnosedConditions] = useState<string[]>([]);
  const [naturalSkinColor, setNaturalSkinColor] = useState('');
  const [sunReaction, setSunReaction] = useState('');
  const [postInflammatoryPigmentation, setPostInflammatoryPigmentation] = useState('');
  const [skinConcerns, setSkinConcerns] = useState<string[]>([]);
  const [primaryGoals, setPrimaryGoals] = useState<string[]>([]);
  const [sunscreenUsage, setSunscreenUsage] = useState('');
  const [dailyWaterIntake, setDailyWaterIntake] = useState('');

  // Preload images
  useEffect(() => {
    const preloadImages = async () => {
      try {
        await Promise.all([
          Image.prefetch(Image.resolveAssetSource(require('../../assets/images/loading.gif')).uri),
          Image.prefetch(Image.resolveAssetSource(require('../../assets/images/texture-background.png')).uri),
        ]);
        setImagesLoaded(true);
      } catch (error) {
        console.log('Error preloading images:', error);
        setImagesLoaded(true);
      }
    };
    preloadImages();
  }, []);

  // Mapbox city search with debounce
  const searchCities = useCallback(async (query: string) => {
    if (!query || query.length < 2) {
      setCityPredictions([]);
      return;
    }

    if (!MAPBOX_ACCESS_TOKEN) {
      console.log('Mapbox token not configured');
      return;
    }

    setIsSearchingCities(true);
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?types=place&limit=5&access_token=${MAPBOX_ACCESS_TOKEN}`
      );
      const data = await response.json();

      if (data.features) {
        setCityPredictions(
          data.features.map((feature: any) => ({
            id: feature.id,
            place_name: feature.place_name,
            text: feature.text,
          }))
        );
      }
    } catch (error) {
      console.error('Error searching cities:', error);
    } finally {
      setIsSearchingCities(false);
    }
  }, []);

  // Debounced city search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      searchCities(locationSearch);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [locationSearch, searchCities]);

  // Handle city selection
  const handleCitySelect = (city: CityPrediction) => {
    setLocation(city.place_name);
    setLocationSearch(city.place_name);
    setCityPredictions([]);
  };

  // Calculate age from birth date
  const calculateAge = (date: Date): number => {
    const today = new Date();
    let age = today.getFullYear() - date.getFullYear();
    const monthDiff = today.getMonth() - date.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < date.getDate())) {
      age--;
    }
    return age;
  };

  // Handle date change
  const onDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selectedDate) {
      setBirthDate(selectedDate);
    }
  };

  // Format date for display
  const formatDate = (date: Date): string => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'];
    return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  };

  const toggleArrayItem = (
    array: string[],
    setArray: React.Dispatch<React.SetStateAction<string[]>>,
    item: string,
    maxItems?: number
  ) => {
    if (array.includes(item)) {
      setArray(array.filter(i => i !== item));
    } else {
      if (maxItems && array.length >= maxItems) {
        // Remove first item if at max
        setArray([...array.slice(1), item]);
      } else {
        setArray([...array, item]);
      }
    }
  };

  const handleNext = async () => {
    if (step < TOTAL_STEPS) {
      setStep(step + 1);
    } else {
      await saveOnboardingData();
    }
  };

  const saveOnboardingData = async () => {
    if (!user) return;

    try {
      setIsLoading(true);

      // Save to Convex
      await saveSkinProfile({
        userId: user.id,
        location,
        age: calculateAge(birthDate),
        gender,
        skinFeelAfterWashing,
        oilinessTime,
        poreSize,
        productSensitivity,
        diagnosedConditions,
        naturalSkinColor,
        sunReaction,
        postInflammatoryPigmentation,
        skinConcerns,
        primaryGoals,
        sunscreenUsage,
        dailyWaterIntake,
      });

      // Update Clerk metadata to mark onboarding complete
      await user.update({
        unsafeMetadata: {
          onboardingComplete: true,
          onboardingDate: new Date().toISOString(),
        },
      });

      // Navigate to camera capture
      router.push('/(auth)/pre-camera');
    } catch (err: any) {
      console.error('Error saving onboarding data:', err);
      Alert.alert('Error', 'Failed to save your information. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      router.replace('/(auth)/signup');
    }
  };

  const isStepValid = () => {
    switch (step) {
      case 1: return true; // Welcome screen
      case 2: return location.trim().length > 0;
      case 3: return calculateAge(birthDate) > 0 && calculateAge(birthDate) < 120;
      case 4: return gender.length > 0;
      case 5: return skinFeelAfterWashing.length > 0;
      case 6: return oilinessTime.length > 0;
      case 7: return poreSize.length > 0;
      case 8: return productSensitivity.length > 0;
      case 9: return diagnosedConditions.length > 0;
      case 10: return naturalSkinColor.length > 0;
      case 11: return sunReaction.length > 0;
      case 12: return postInflammatoryPigmentation.length > 0;
      case 13: return skinConcerns.length > 0;
      case 14: return primaryGoals.length > 0;
      case 15: return sunscreenUsage.length > 0;
      case 16: return dailyWaterIntake.length > 0;
      default: return true;
    }
  };

  const renderSingleSelect = (
    options: { value: string; label: string }[],
    selected: string,
    setSelected: (value: string) => void
  ) => (
    <View style={localStyles.optionsContainer}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.value}
          style={[
            localStyles.optionButton,
            selected === option.value && localStyles.optionButtonSelected,
          ]}
          onPress={() => setSelected(option.value)}
          disabled={isLoading}
        >
          <Text
            style={[
              localStyles.optionText,
              selected === option.value && localStyles.optionTextSelected,
            ]}
          >
            {option.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderMultiSelect = (
    options: string[],
    selected: string[],
    setSelected: React.Dispatch<React.SetStateAction<string[]>>,
    maxItems?: number
  ) => (
    <View style={localStyles.optionsGrid}>
      {options.map((option) => (
        <TouchableOpacity
          key={option}
          style={[
            localStyles.optionChip,
            selected.includes(option) && localStyles.optionChipSelected,
          ]}
          onPress={() => toggleArrayItem(selected, setSelected, option, maxItems)}
          disabled={isLoading}
        >
          <Text
            style={[
              localStyles.optionChipText,
              selected.includes(option) && localStyles.optionChipTextSelected,
            ]}
          >
            {option}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderContent = () => {
    switch (step) {
      case 1:
        return (
          <View style={styles.background}>
            <View>
              <Text style={styles.onboardingTitle}>Welcome to Sister Skincare</Text>
              <Text style={styles.onboardingSubtitle}>{"Let's personalize your skincare journey"}</Text>
              <Text style={localStyles.timeEstimate}>This should only take about 5-10 minutes</Text>
              <View style={localStyles.referencesBox}>
                <Text style={localStyles.referencesTitle}>Science-backed assessment based on:</Text>
                <Text style={localStyles.referenceText}>Baumann Skin Type Indicator (BSTI)</Text>
                <Text style={localStyles.referenceText}>Fitzpatrick Phototype Classification</Text>
                <Text style={localStyles.referenceText}>Dermatology Life Quality Index</Text>
              </View>
            </View>
          </View>
        );

      case 2:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>{"What's your location?"}</Text>
            <Text style={localStyles.questionSubtitle}>This helps us consider your local climate</Text>
            <View style={localStyles.locationContainer}>
              <TextInput
                style={styles.input}
                placeholder="Start typing your city..."
                placeholderTextColor={colors.gray}
                value={locationSearch}
                onChangeText={(text) => {
                  setLocationSearch(text);
                  if (!text) setLocation('');
                }}
                editable={!isLoading}
              />
              {isSearchingCities && (
                <ActivityIndicator size="small" color={colors.secondary} style={localStyles.searchingIndicator} />
              )}
              {cityPredictions.length > 0 && (
                <View style={localStyles.predictionsContainer}>
                  {cityPredictions.map((city) => (
                    <TouchableOpacity
                      key={city.id}
                      style={localStyles.predictionItem}
                      onPress={() => handleCitySelect(city)}
                    >
                      <Ionicons name="location-outline" size={18} color={colors.gray} />
                      <Text style={localStyles.predictionText} numberOfLines={1}>
                        {city.place_name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {location && !cityPredictions.length && (
                <View style={localStyles.selectedLocation}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.accent2} />
                  <Text style={localStyles.selectedLocationText}>{location}</Text>
                </View>
              )}
            </View>
          </View>
        );

      case 3:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>{"When's your birthday?"}</Text>
            <Text style={localStyles.questionSubtitle}>We use this to calculate your age</Text>

            {Platform.OS === 'android' && (
              <TouchableOpacity
                style={localStyles.datePickerButton}
                onPress={() => setShowDatePicker(true)}
                disabled={isLoading}
              >
                <Ionicons name="calendar-outline" size={24} color={colors.secondary} />
                <Text style={localStyles.datePickerButtonText}>{formatDate(birthDate)}</Text>
              </TouchableOpacity>
            )}

            {showDatePicker && (
              <View style={localStyles.datePickerContainer}>
                <DateTimePicker
                  value={birthDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onDateChange}
                  maximumDate={new Date()}
                  minimumDate={new Date(1920, 0, 1)}
                  style={localStyles.datePicker}
                />
              </View>
            )}

            <View style={localStyles.ageDisplay}>
              <Text style={localStyles.ageLabel}>Your age:</Text>
              <Text style={localStyles.ageValue}>{calculateAge(birthDate)} years old</Text>
            </View>
          </View>
        );

      case 4:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>What is your gender?</Text>
            {renderSingleSelect(GENDER_OPTIONS, gender, setGender)}
          </View>
        );

      case 5:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>How does your skin feel 2-3 hours after washing?</Text>
            <Text style={localStyles.questionSubtitle}>(Without applying any products)</Text>
            <Text style={localStyles.scientificNote}>Based on Baumann Skin Type Indicator</Text>
            {renderSingleSelect(SKIN_FEEL_OPTIONS, skinFeelAfterWashing, setSkinFeelAfterWashing)}
          </View>
        );

      case 6:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>When does your skin typically become oily?</Text>
            <Text style={localStyles.scientificNote}>Circadian rhythm indicator - sebum peaks in early afternoon</Text>
            {renderSingleSelect(OILINESS_TIME_OPTIONS, oilinessTime, setOilinessTime)}
          </View>
        );

      case 7:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>How would you describe your pore size?</Text>
            {renderSingleSelect(PORE_SIZE_OPTIONS, poreSize, setPoreSize)}
          </View>
        );

      case 8:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>Do skincare products cause reactions?</Text>
            <Text style={localStyles.questionSubtitle}>(Breakouts, rash, itching, or stinging)</Text>
            {renderSingleSelect(SENSITIVITY_OPTIONS, productSensitivity, setProductSensitivity)}
          </View>
        );

      case 9:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>Have you been diagnosed with any of these?</Text>
            <Text style={localStyles.questionSubtitle}>Select all that apply</Text>
            {renderMultiSelect(DIAGNOSED_CONDITIONS, diagnosedConditions, setDiagnosedConditions)}
          </View>
        );

      case 10:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>What is your natural skin color?</Text>
            <Text style={localStyles.scientificNote}>Based on Fitzpatrick Phototype Classification</Text>
            {renderSingleSelect(SKIN_COLOR_OPTIONS, naturalSkinColor, setNaturalSkinColor)}
          </View>
        );

      case 11:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>How does your skin react to sun exposure?</Text>
            <Text style={localStyles.questionSubtitle}>(Without sun protection)</Text>
            {renderSingleSelect(SUN_REACTION_OPTIONS, sunReaction, setSunReaction)}
          </View>
        );

      case 12:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>Do you develop dark spots after skin injuries or acne?</Text>
            <Text style={localStyles.questionSubtitle}>(Post-inflammatory hyperpigmentation)</Text>
            {renderSingleSelect(PIGMENTATION_OPTIONS, postInflammatoryPigmentation, setPostInflammatoryPigmentation)}
          </View>
        );

      case 13:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>What are your skin concerns?</Text>
            <Text style={localStyles.questionSubtitle}>Select all that apply</Text>
            {renderMultiSelect(SKIN_CONCERNS, skinConcerns, setSkinConcerns)}
          </View>
        );

      case 14:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>What are your primary skin goals?</Text>
            <Text style={localStyles.questionSubtitle}>Select up to 3</Text>
            {renderMultiSelect(SKIN_GOALS, primaryGoals, setPrimaryGoals, 3)}
          </View>
        );

      case 15:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>How often do you use sunscreen?</Text>
            {renderSingleSelect(SUNSCREEN_OPTIONS, sunscreenUsage, setSunscreenUsage)}
          </View>
        );

      case 16:
        return (
          <View style={styles.background}>
            <Text style={styles.onboardingTitle}>How would you rate your daily water intake?</Text>
            {renderSingleSelect(WATER_INTAKE_OPTIONS, dailyWaterIntake, setDailyWaterIntake)}
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: 'transparent' }]}>
      <ImageBackground
        source={step === 1
          ? require('../../assets/images/loading.gif')
          : require('../../assets/images/texture-background.png')
        }
        style={{ flex: 1 }}
        resizeMode="cover"
      >
        <ScrollView
          contentContainerStyle={{flexGrow: 1}}
          style={{backgroundColor: 'transparent'}}
        >
          {/* Progress Dots with Back Button */}
          <View style={dotStyles.progressContainer}>
            <TouchableOpacity
              style={dotStyles.backButton}
              onPress={handleBack}
              disabled={isLoading}
            >
              <Ionicons name="chevron-back" size={24} color={colors.secondary} />
            </TouchableOpacity>

            <View style={dotStyles.dotsWrapper}>
              <Text style={dotStyles.progressText}>{step} of {TOTAL_STEPS}</Text>
              <View style={dotStyles.progressBar}>
                <View style={[dotStyles.progressFill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
              </View>
            </View>

            {/* Empty view for balance */}
            <View style={dotStyles.emptySpace} />
          </View>
          {renderContent()}
        </ScrollView>
        <View style={styles.bottomContainer}>
          <TouchableOpacity
            style={[
              styles.primaryButton,
              !isStepValid() && styles.buttonDisabled
            ]}
            onPress={handleNext}
            disabled={!isStepValid() || isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>
                {step === TOTAL_STEPS ? 'Get Started' : 'Next'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ImageBackground>
    </View>
  );
}

const dotStyles = StyleSheet.create({
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: 'transparent',
  },
  backButton: {
    width: 40,
  },
  dotsWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  progressText: {
    fontSize: 14,
    color: colors.secondary,
    fontWeight: '600',
    marginBottom: 8,
  },
  progressBar: {
    width: '80%',
    height: 4,
    backgroundColor: colors.lightGray,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.secondary,
    borderRadius: 2,
  },
  emptySpace: {
    width: 40,
  },
});

const localStyles = StyleSheet.create({
  timeEstimate: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
  referencesBox: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    marginHorizontal: 20,
  },
  referencesTitle: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: '600',
    marginBottom: 8,
  },
  referenceText: {
    fontSize: 11,
    color: colors.gray,
    marginBottom: 4,
  },
  questionSubtitle: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    marginBottom: 16,
  },
  scientificNote: {
    fontSize: 11,
    color: colors.secondary,
    textAlign: 'center',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  optionsContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  optionButton: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.lightGray,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  optionButtonSelected: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondary + '10',
  },
  optionText: {
    fontSize: 15,
    color: colors.secondary,
    textAlign: 'center',
  },
  optionTextSelected: {
    fontWeight: '600',
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 10,
  },
  optionChip: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.lightGray,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  optionChipSelected: {
    borderColor: colors.secondary,
    backgroundColor: colors.secondary,
  },
  optionChipText: {
    fontSize: 14,
    color: colors.secondary,
  },
  optionChipTextSelected: {
    color: colors.white,
    fontWeight: '600',
  },

  // Location autocomplete styles
  locationContainer: {
    paddingHorizontal: 20,
    width: '100%',
  },
  searchingIndicator: {
    position: 'absolute',
    right: 36,
    top: 18,
  },
  predictionsContainer: {
    backgroundColor: colors.white,
    borderRadius: 12,
    marginTop: 8,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  predictionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
    gap: 10,
  },
  predictionText: {
    flex: 1,
    fontSize: 14,
    color: colors.secondary,
  },
  selectedLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: colors.accent2 + '20',
    borderRadius: 8,
    gap: 8,
  },
  selectedLocationText: {
    flex: 1,
    fontSize: 14,
    color: colors.secondary,
    fontWeight: '500',
  },

  // Date picker styles
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.lightGray,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginHorizontal: 20,
    gap: 12,
  },
  datePickerButtonText: {
    fontSize: 18,
    color: colors.secondary,
    fontWeight: '500',
  },
  datePickerContainer: {
    alignItems: 'center',
    marginHorizontal: 20,
    backgroundColor: colors.white,
    borderRadius: 12,
    overflow: 'hidden',
  },
  datePicker: {
    width: '100%',
    height: 200,
  },
  ageDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: colors.accent2 + '20',
    borderRadius: 12,
    marginHorizontal: 20,
    gap: 8,
  },
  ageLabel: {
    fontSize: 14,
    color: colors.gray,
  },
  ageValue: {
    fontSize: 18,
    color: colors.secondary,
    fontWeight: '700',
  },
});
