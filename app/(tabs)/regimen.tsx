// File: app/(tabs)/regimen.tsx
// Enhanced regimen with customizable skin steps and animations
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';
import { api } from '../../convex/_generated/api';
import { colors } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';

type BooState = 'normal' | 'clean' | 'toner' | 'sunscreen' | 'night' | 'unhappy';
type FitzpatrickType = 1 | 2 | 3 | 4 | 5 | 6;
type BoosisType = 1 | 2 | 3 | 4 | 5 | 6;

// Fitzpatrick type descriptions and opacity mapping
const FITZPATRICK_TYPES: { type: FitzpatrickType; name: string; description: string; opacity: number }[] = [
  { type: 1, name: 'Type I', description: 'Very fair, pale white', opacity: 0.45 },
  { type: 2, name: 'Type II', description: 'Fair, white', opacity: 0.55 },
  { type: 3, name: 'Type III', description: 'Medium, white to olive', opacity: 0.7 },
  { type: 4, name: 'Type IV', description: 'Olive, moderate brown', opacity: 0.8 },
  { type: 5, name: 'Type V', description: 'Brown, dark brown', opacity: 0.9 },
  { type: 6, name: 'Type VI', description: 'Very dark brown to black', opacity: 1.0 },
];

// Position offsets for each Boosis in the combined image (2 rows x 3 cols)
const BOOSIS_POSITIONS: Record<FitzpatrickType, { row: number; col: number }> = {
  1: { row: 0, col: 0 }, // Top left
  2: { row: 0, col: 1 }, // Top middle
  3: { row: 0, col: 2 }, // Top right
  4: { row: 1, col: 0 }, // Bottom left
  5: { row: 1, col: 1 }, // Bottom middle
  6: { row: 1, col: 2 }, // Bottom right
};

// All available skin steps (from PNG files, excluding body wash)
const ALL_SKIN_STEPS = [
  { id: 'cleanser', name: 'Cleanser', order: 1, timeOfDay: 'both' },
  { id: 'exfoliator', name: 'Exfoliator', order: 2, timeOfDay: 'evening' },
  { id: 'toner', name: 'Toner', order: 3, timeOfDay: 'both' },
  { id: 'serum', name: 'Serum', order: 4, timeOfDay: 'both' },
  { id: 'face-mask', name: 'Face Mask', order: 5, timeOfDay: 'evening' },
  { id: 'clay-mask', name: 'Clay Mask', order: 5, timeOfDay: 'evening' },
  { id: 'eye-cream', name: 'Eye Cream', order: 6, timeOfDay: 'both' },
  { id: 'moisturizer', name: 'Moisturizer', order: 7, timeOfDay: 'both' },
  { id: 'sunscreen', name: 'Sunscreen', order: 8, timeOfDay: 'morning' },
  { id: 'facial-mist', name: 'Facial Mist', order: 9, timeOfDay: 'both' },
  { id: 'lip-scrub', name: 'Lip Scrub', order: 10, timeOfDay: 'evening' },
  { id: 'lip-balm', name: 'Lip Balm', order: 11, timeOfDay: 'both' },
  { id: 'pimple-patch', name: 'Pimple Patch', order: 12, timeOfDay: 'evening' },
  { id: 'aloe-vera-gel', name: 'Aloe Vera Gel', order: 13, timeOfDay: 'both' },
  { id: 'body-lotion', name: 'Body Lotion', order: 14, timeOfDay: 'both' },
];

// Skin step images
const STEP_IMAGES: Record<string, any> = {
  'cleanser': require('../../assets/skinsteps/cleanser.png'),
  'exfoliator': require('../../assets/skinsteps/exfoliator.png'),
  'toner': require('../../assets/skinsteps/toner.png'),
  'serum': require('../../assets/skinsteps/serum.png'),
  'face-mask': require('../../assets/skinsteps/face-mask.png'),
  'clay-mask': require('../../assets/skinsteps/clay-mask.png'),
  'eye-cream': require('../../assets/skinsteps/eye-cream.png'),
  'moisturizer': require('../../assets/skinsteps/moisturizer.png'),
  'sunscreen': require('../../assets/skinsteps/sunscreen.png'),
  'facial-mist': require('../../assets/skinsteps/facial-mist.png'),
  'lip-scrub': require('../../assets/skinsteps/lip-scrub.png'),
  'lip-balm': require('../../assets/skinsteps/lip-balm.png'),
  'pimple-patch': require('../../assets/skinsteps/pimple-patch.png'),
  'aloe-vera-gel': require('../../assets/skinsteps/aloe-vera-gel.png'),
  'body-lotion': require('../../assets/skinsteps/body-lotion.png'),
};

// Map steps to Boosis states
const getNextBooState = (stepId: string, isEvening: boolean): BooState => {
  switch (stepId) {
    case 'cleanser':
    case 'exfoliator':
      return 'clean';
    case 'toner':
      return 'toner';
    case 'sunscreen':
      return 'sunscreen';
    case 'moisturizer':
    case 'face-mask':
    case 'clay-mask':
    case 'eye-cream':
      return isEvening ? 'night' : 'clean';
    default:
      return isEvening ? 'night' : 'clean';
  }
};

// State images for Boosis Type 1 (Pearl) - TI prefix
const BOO_IMAGES_TYPE1: Record<BooState, any> = {
  normal: require('../../assets/boo/TI_normal-state.png'),
  clean: require('../../assets/boo/TI_clean-state.png'),
  toner: require('../../assets/boo/TI_clean-state.png'), // Fallback to clean (no toner state for T1)
  sunscreen: require('../../assets/boo/TI_sunscreen-state.png'),
  night: require('../../assets/boo/TI_night-state.png'),
  unhappy: require('../../assets/boo/TI_normal-state.png'), // Fallback to normal (no unhappy state for T1)
};

// State images for Boosis Type 2 (Peach) - has all states including unhappy
const BOO_IMAGES_TYPE2: Record<BooState, any> = {
  normal: require('../../assets/boo/normal-state.png'),
  clean: require('../../assets/boo/clean-state.png'),
  toner: require('../../assets/boo/toner-state.png'),
  sunscreen: require('../../assets/boo/sunscreen-state.png'),
  night: require('../../assets/boo/night-state.png'),
  unhappy: require('../../assets/boo/unhappy-state.png'),
};

// State images for Boosis Type 3 (Honey) - TIII prefix
const BOO_IMAGES_TYPE3: Record<BooState, any> = {
  normal: require('../../assets/boo/TIII_normal-state.png'),
  clean: require('../../assets/boo/boosis-type-3.png'), // Fallback to static (no clean state for T3)
  toner: require('../../assets/boo/boosis-type-3.png'), // Fallback to static (no toner state for T3)
  sunscreen: require('../../assets/boo/TIII_sunscreen-state.png'),
  night: require('../../assets/boo/TIII_night-state.png'),
  unhappy: require('../../assets/boo/TIII_normal-state.png'), // Fallback to normal (no unhappy state for T3)
};

// State images for Boosis Type 4 (Caramel) - TIV prefix
const BOO_IMAGES_TYPE4: Record<BooState, any> = {
  normal: require('../../assets/boo/TIV_normal-state.png'),
  clean: require('../../assets/boo/TIV_clean-state.png'),
  toner: require('../../assets/boo/TIV_clean-state.png'), // Fallback to clean (no toner state for T4)
  sunscreen: require('../../assets/boo/TIV_sunscreen-state.png'),
  night: require('../../assets/boo/TIV_night-state.png'),
  unhappy: require('../../assets/boo/TIV_normal-state.png'), // Fallback to normal (no unhappy state for T4)
};

// State images for Boosis Type 5 (Cocoa) - TV prefix
const BOO_IMAGES_TYPE5: Record<BooState, any> = {
  normal: require('../../assets/boo/TV_normal-state.png'),
  clean: require('../../assets/boo/TV_clean-state.png'),
  toner: require('../../assets/boo/TV_clean-state.png'), // Fallback to clean (no toner state for T5)
  sunscreen: require('../../assets/boo/TV_sunscreen-state.png'),
  night: require('../../assets/boo/TV_night-state.png'),
  unhappy: require('../../assets/boo/TV_normal-state.png'), // Fallback to normal (no unhappy state for T5)
};

// State images for Boosis Type 6 (Espresso) - TVI prefix
const BOO_IMAGES_TYPE6: Record<BooState, any> = {
  normal: require('../../assets/boo/TVI_normal-state.png'),
  clean: require('../../assets/boo/TVI_clean-state.png'),
  toner: require('../../assets/boo/TVI_clean-state.png'), // Fallback to clean (no toner state for T6)
  sunscreen: require('../../assets/boo/TVI_sunscreen_state.png'),
  night: require('../../assets/boo/TVI_night-state.png'),
  unhappy: require('../../assets/boo/TVI_normal-state.png'), // Fallback to normal (no unhappy state for T6)
};

// Static images for all Boosis types (used for selection)
const BOOSIS_STATIC_IMAGES: Record<BoosisType, any> = {
  1: require('../../assets/boo/boosis-type-1.png'),
  2: require('../../assets/boo/boosis-type-2.png'),
  3: require('../../assets/boo/boosis-type-3.png'),
  4: require('../../assets/boo/boosis-type-4.png'),
  5: require('../../assets/boo/boosis-type-5.png'),
  6: require('../../assets/boo/boosis-type-6.png'),
};

// Boosis type info for selection screen
const BOOSIS_INFO: { type: BoosisType; name: string }[] = [
  { type: 1, name: 'Pearl' },
  { type: 2, name: 'Peach' },
  { type: 3, name: 'Honey' },
  { type: 4, name: 'Caramel' },
  { type: 5, name: 'Cocoa' },
  { type: 6, name: 'Espresso' },
];

export default function Regimen() {
  const { user } = useUser();
  const { colors: themeColors, isDarkMode } = useTheme();

  // Convex queries and mutations
  const skinProfile = useQuery(api.skinProfile.getSkinProfile,
    user?.id ? { userId: user.id } : 'skip'
  );
  const updateBoosis = useMutation(api.skinProfile.updateSelectedBoosis);

  // Flow state: 'step-selection' -> 'boosis-selection' -> 'routine'
  const [flowState, setFlowState] = useState<'step-selection' | 'boosis-selection' | 'routine'>('step-selection');

  // Step selection state
  const [showStepSelection, setShowStepSelection] = useState(true);
  const [selectedSteps, setSelectedSteps] = useState<string[]>([]);

  // Boosis selection state
  const [selectedBoosis, setSelectedBoosis] = useState<BoosisType | null>(null);

  // Routine state
  const [currentStep, setCurrentStep] = useState(0);
  const [booState, setBooState] = useState<BooState>('normal');
  const [isEvening, setIsEvening] = useState(false);
  const [appliedSteps, setAppliedSteps] = useState<Set<number>>(new Set()); // Track which steps were applied

  // Animation values
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const productBounceAnim = useRef(new Animated.Value(0)).current;
  const productZoomAnim = useRef(new Animated.Value(1)).current;
  const productOpacityAnim = useRef(new Animated.Value(1)).current;
  const pulseCount = useRef(2);
  const confettiRef = useRef<any>(null);

  // Load selected Boosis from Convex profile
  useEffect(() => {
    if (skinProfile?.selectedBoosis) {
      setSelectedBoosis(skinProfile.selectedBoosis as BoosisType);
    }
  }, [skinProfile?.selectedBoosis]);

  // Determine time of day
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour >= 18) {
      setIsEvening(true);
      setBooState('unhappy');
    } else if (hour >= 12) {
      setIsEvening(false);
      setBooState('unhappy');
    } else {
      setIsEvening(false);
      setBooState('normal');
    }
  }, []);

  // Product bounce animation (continuous while on step)
  useEffect(() => {
    if (!showStepSelection && selectedSteps.length > 0) {
      const bounceAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(productBounceAnim, {
            toValue: -15,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(productBounceAnim, {
            toValue: 0,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      );
      bounceAnimation.start();
      return () => bounceAnimation.stop();
    }
  }, [currentStep, showStepSelection, selectedSteps]);

  // Pulse animation when booState changes
  useEffect(() => {
    const pulses = pulseCount.current;
    const pulseSequence = Animated.sequence(
      Array(pulses).fill(0).flatMap(() => [
        Animated.timing(scaleAnim, {
          toValue: 1.15,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ])
    );
    pulseSequence.start();
    pulseCount.current = pulseCount.current === 2 ? 3 : 2;
  }, [booState]);

  // Get sorted routine based on selected steps
  const routine = selectedSteps
    .map(id => ALL_SKIN_STEPS.find(s => s.id === id)!)
    .filter(Boolean)
    .sort((a, b) => a.order - b.order);

  const currentProduct = routine[currentStep];
  const isComplete = currentStep >= routine.length - 1 && appliedSteps.has(routine.length - 1);

  // Completion animation
  useEffect(() => {
    if (isComplete) {
      confettiRef.current?.start();
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.3,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1.2,
          friction: 4,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isComplete]);

  const toggleStepSelection = (stepId: string) => {
    setSelectedSteps(prev =>
      prev.includes(stepId)
        ? prev.filter(id => id !== stepId)
        : [...prev, stepId]
    );
  };

  const startRoutine = () => {
    if (selectedSteps.length > 0) {
      // If no Boosis selected, go to Boosis selection first
      if (!selectedBoosis) {
        setFlowState('boosis-selection');
      } else {
        // Already have a Boosis, go straight to routine
        setFlowState('routine');
        setShowStepSelection(false);
        setCurrentStep(0);
        setAppliedSteps(new Set());
        setBooState(isEvening ? 'unhappy' : 'normal');
      }
    }
  };

  // Track if we're editing Boosis from routine (vs initial selection)
  const [isEditingBoosis, setIsEditingBoosis] = useState(false);

  const handleBoosisSelect = async (boosisType: BoosisType) => {
    setSelectedBoosis(boosisType);

    // Save to Convex
    if (user?.id) {
      try {
        await updateBoosis({ userId: user.id, selectedBoosis: boosisType });
      } catch (error) {
        console.error('Error saving Boosis selection:', error);
      }
    }

    // If editing from routine, go back to routine without resetting progress
    if (isEditingBoosis) {
      setIsEditingBoosis(false);
      setFlowState('routine');
      return;
    }

    // Proceed to routine (initial selection)
    setFlowState('routine');
    setShowStepSelection(false);
    setCurrentStep(0);
    setAppliedSteps(new Set());
    setBooState(isEvening ? 'unhappy' : 'normal');
  };

  const handleBack = () => {
    if (currentStep > 0) {
      const newStep = currentStep - 1;
      setCurrentStep(newStep);

      // Find the last applied step before or at newStep to determine correct Boosis state
      let lastAppliedState: BooState = isEvening ? 'unhappy' : 'normal';
      for (let i = newStep; i >= 0; i--) {
        if (appliedSteps.has(i)) {
          lastAppliedState = getNextBooState(routine[i].id, isEvening);
          break;
        }
      }
      setBooState(lastAppliedState);
    }
  };

  const handleApply = () => {
    // Zoom animation for product
    Animated.parallel([
      Animated.timing(productZoomAnim, {
        toValue: 2,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(productOpacityAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Reset product animation
      productZoomAnim.setValue(1);
      productOpacityAnim.setValue(1);

      // Mark step as applied
      setAppliedSteps(prev => new Set([...prev, currentStep]));

      // Update Boosis state
      setBooState(getNextBooState(currentProduct.id, isEvening));

      // Move to next step
      if (currentStep < routine.length - 1) {
        setCurrentStep(currentStep + 1);
      }
    });
  };

  const handleSkip = () => {
    // Skip without applying - don't change Boo's state, don't mark as applied
    if (currentStep < routine.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const resetRoutine = () => {
    setFlowState('step-selection');
    setShowStepSelection(true);
    setCurrentStep(0);
    setAppliedSteps(new Set());
    setBooState(isEvening ? 'unhappy' : 'normal');
  };

  // Get the correct Boosis image based on selection and state
  const getBoosisImage = () => {
    // Type 1 (Pearl) uses TI state images
    if (selectedBoosis === 1) {
      return BOO_IMAGES_TYPE1[booState];
    }

    // Type 2 (Peach) uses the original state images
    if (selectedBoosis === 2) {
      return BOO_IMAGES_TYPE2[booState];
    }

    // Type 3 (Honey) uses TIII state images
    if (selectedBoosis === 3) {
      return BOO_IMAGES_TYPE3[booState];
    }

    // Type 4 (Caramel) uses TIV state images
    if (selectedBoosis === 4) {
      return BOO_IMAGES_TYPE4[booState];
    }

    // Type 5 (Cocoa) uses TV state images
    if (selectedBoosis === 5) {
      return BOO_IMAGES_TYPE5[booState];
    }

    // Type 6 (Espresso) uses TVI state images
    if (selectedBoosis === 6) {
      return BOO_IMAGES_TYPE6[booState];
    }

    // Default fallback to Type 2 images if no Boosis selected
    return BOO_IMAGES_TYPE2[booState];
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning!';
    if (hour < 18) return 'Good Afternoon!';
    return 'Good Evening!';
  };

  const getBooMessage = () => {
    if (isComplete) return "Routine complete! Boosis is glowing! ✨";
    if (booState === 'unhappy') {
      return isEvening ? "Boosis needs their night routine! 😢" : "Boosis needs skincare! 😢";
    }
    if (booState === 'sunscreen') return "Boosis is protected! ☀️";
    if (booState === 'night') return "Boosis is ready for bed! 💤";
    if (booState === 'clean') return "Boosis feels fresh! 🧼";
    if (booState === 'toner') return "Boosis is balanced! 💧";
    return "Boosis is waiting for skincare!";
  };

  // Step Selection Screen
  if (flowState === 'step-selection') {
    return (
      <ScrollView style={[styles.container, { backgroundColor: themeColors.primary }]} contentContainerStyle={styles.content}>
        <Image
          source={require('../../assets/images/Sister-Skincare-Logo-1.png')}
          style={[styles.logo, isDarkMode && { tintColor: '#FFFFFF' }]}
          resizeMode="contain"
        />

        <Text style={[styles.selectionTitle, { color: themeColors.secondary }]}>Select Your Skin Steps</Text>
        <Text style={[styles.selectionSubtitle, { color: themeColors.gray }]}>
          Choose the products for your {isEvening ? 'evening' : 'morning'} routine
        </Text>

        <View style={styles.stepsGrid}>
          {ALL_SKIN_STEPS.map((step) => {
            const isSelected = selectedSteps.includes(step.id);
            const isRecommended = step.timeOfDay === 'both' ||
              (isEvening ? step.timeOfDay === 'evening' : step.timeOfDay === 'morning');

            return (
              <TouchableOpacity
                key={step.id}
                style={[
                  styles.stepCard,
                  isSelected && styles.stepCardSelected,
                  !isRecommended && styles.stepCardNotRecommended,
                ]}
                onPress={() => toggleStepSelection(step.id)}
              >
                <Image
                  source={STEP_IMAGES[step.id]}
                  style={styles.stepImage}
                  resizeMode="contain"
                />
                <Text style={[
                  styles.stepName,
                  { color: themeColors.secondary },
                  isSelected && styles.stepNameSelected,
                ]}>
                  {step.name}
                </Text>
                {isSelected && (
                  <View style={styles.checkmark}>
                    <Ionicons name="checkmark-circle" size={24} color={colors.accent2} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={[
            styles.startButton,
            { backgroundColor: themeColors.secondary },
            selectedSteps.length === 0 && styles.startButtonDisabled,
          ]}
          onPress={startRoutine}
          disabled={selectedSteps.length === 0}
        >
          <Text style={[styles.startButtonText, { color: themeColors.primary }]}>
            Start Routine ({selectedSteps.length} steps)
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // Boosis Selection Screen
  if (flowState === 'boosis-selection') {
    return (
      <ScrollView style={[styles.container, { backgroundColor: themeColors.primary }]} contentContainerStyle={styles.content}>
        <Image
          source={require('../../assets/images/Sister-Skincare-Logo-1.png')}
          style={[styles.logo, isDarkMode && { tintColor: '#FFFFFF' }]}
          resizeMode="contain"
        />

        <Text style={[styles.selectionTitle, { color: themeColors.secondary }]}>Choose Your Boosis</Text>
        <Text style={[styles.selectionSubtitle, { color: themeColors.gray }]}>
          Pick your skincare companion to join you on your journey!
        </Text>

        <View style={styles.boosisGrid}>
          {BOOSIS_INFO.map((boosis) => (
            <TouchableOpacity
              key={boosis.type}
              style={styles.boosisCard}
              onPress={() => handleBoosisSelect(boosis.type)}
              activeOpacity={0.7}
            >
              <Image
                source={BOOSIS_STATIC_IMAGES[boosis.type]}
                style={styles.boosisImage}
                resizeMode="contain"
              />
              <Text style={[styles.boosisName, { color: themeColors.secondary }]}>{boosis.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={styles.backToStepsButton}
          onPress={() => {
            if (isEditingBoosis) {
              setIsEditingBoosis(false);
              setFlowState('routine');
            } else {
              setFlowState('step-selection');
            }
          }}
        >
          <Ionicons name="arrow-back" size={20} color={themeColors.secondary} />
          <Text style={[styles.backToStepsText, { color: themeColors.secondary }]}>
            {isEditingBoosis ? 'Back to Routine' : 'Back to Products'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // Routine Screen
  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.primary }]} contentContainerStyle={styles.content}>
      <Image
        source={require('../../assets/images/Sister-Skincare-Logo-1.png')}
        style={[styles.logo, isDarkMode && { tintColor: '#FFFFFF' }]}
        resizeMode="contain"
      />

      {/* Edit Routine Button */}
      <TouchableOpacity style={styles.editButton} onPress={resetRoutine}>
        <Ionicons name="settings-outline" size={20} color={themeColors.secondary} />
        <Text style={[styles.editButtonText, { color: themeColors.secondary }]}>Edit Routine</Text>
      </TouchableOpacity>

      {/* Step Counter */}
      <Text style={[styles.stepCounter, { color: themeColors.secondary }]}>
        Step {currentStep + 1}: {currentProduct?.name}
      </Text>

      {/* Current Product Image with Bounce */}
      {currentProduct && !isComplete && (
        <Animated.View style={[
          styles.productContainer,
          {
            transform: [
              { translateY: productBounceAnim },
              { scale: productZoomAnim },
            ],
            opacity: productOpacityAnim,
          }
        ]}>
          <Image
            source={STEP_IMAGES[currentProduct.id]}
            style={styles.productImage}
            resizeMode="contain"
          />
        </Animated.View>
      )}

      {/* Boo Display */}
      <View style={styles.booContainer}>
        <Animated.Image
          source={getBoosisImage()}
          style={[
            styles.booImage,
            { transform: [{ scale: scaleAnim }] }
          ]}
          resizeMode="contain"
        />

        <Text style={[styles.greeting, { color: themeColors.secondary }]}>{getGreeting()}</Text>

        <View style={styles.speechBubble}>
          <Text style={styles.booMessage}>{getBooMessage()}</Text>
          <View style={styles.speechBubbleArrow} />
        </View>
      </View>

      {/* Navigation Buttons OR Completion */}
      {isComplete ? (
        <View style={styles.completionCard}>
          <Text style={[styles.completionText, { color: themeColors.secondary }]}>
            🎉 Routine Complete! Boosis is happy!
          </Text>
          <TouchableOpacity style={[styles.restartButton, { backgroundColor: themeColors.secondary }]} onPress={resetRoutine}>
            <Text style={[styles.restartButtonText, { color: themeColors.primary }]}>Start New Routine</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.buttonsContainer}>
          <Pressable
            style={({ pressed }) => [
              styles.blobButton,
              styles.backBlob,
              { borderColor: themeColors.secondary },
              pressed && currentStep > 0 && [styles.blobPressed, { backgroundColor: themeColors.secondary }],
              currentStep === 0 && styles.disabledButton,
            ]}
            onPress={handleBack}
            disabled={currentStep === 0}
          >
            <Text style={[styles.blobLabel, { color: themeColors.secondary }]}>Back</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.blobButton,
              styles.applyBlob,
              { borderColor: themeColors.secondary },
              pressed && [styles.blobPressed, { backgroundColor: themeColors.secondary }],
            ]}
            onPress={handleApply}
          >
            <Text style={[styles.blobLabel, { color: themeColors.secondary }]}>Apply</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.blobButton,
              styles.skipBlob,
              { borderColor: themeColors.secondary },
              pressed && currentStep < routine.length - 1 && [styles.blobPressed, { backgroundColor: themeColors.secondary }],
              currentStep === routine.length - 1 && styles.disabledButton,
            ]}
            onPress={handleSkip}
            disabled={currentStep === routine.length - 1}
          >
            <Text style={[styles.blobLabel, { color: themeColors.secondary }]}>Skip</Text>
          </Pressable>
        </View>
      )}

      {/* Progress Indicator */}
      <View style={styles.progressContainer}>
        {routine.map((_, index) => (
          <View
            key={index}
            style={[
              styles.progressDot,
              index === currentStep && styles.progressDotActive,
              appliedSteps.has(index) && styles.progressDotComplete,
            ]}
          />
        ))}
      </View>

      {/* Choose Your Boosis Button */}
      <TouchableOpacity
        style={styles.chooseBoosisButton}
        onPress={() => {
          setIsEditingBoosis(true);
          setFlowState('boosis-selection');
        }}
      >
        <Ionicons name="heart-outline" size={20} color={themeColors.secondary} />
        <Text style={[styles.chooseBoosisText, { color: themeColors.secondary }]}>Choose Your Boosis</Text>
      </TouchableOpacity>

      <ConfettiCannon
        ref={confettiRef}
        count={200}
        origin={{ x: -10, y: 0 }}
        autoStart={false}
        fadeOut={true}
        fallSpeed={3000}
        colors={[colors.accent1, colors.accent2, colors.accent3, colors.green, colors.purple]}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#E1E0DC',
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
    marginBottom: 20,
  },

  // Step Selection
  selectionTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.secondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  selectionSubtitle: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    marginBottom: 24,
    fontStyle: 'italic',
  },
  stepsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 24,
  },
  stepCard: {
    width: '30%',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.lightGray,
    position: 'relative',
  },
  stepCardSelected: {
    borderColor: colors.accent2,
    backgroundColor: colors.accent2 + '15',
  },
  stepCardNotRecommended: {
    opacity: 0.6,
  },
  stepImage: {
    width: 50,
    height: 50,
    marginBottom: 8,
  },
  stepName: {
    fontSize: 11,
    color: colors.secondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  stepNameSelected: {
    fontWeight: '700',
  },
  checkmark: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: colors.white,
    borderRadius: 12,
  },
  startButton: {
    backgroundColor: colors.secondary,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    alignItems: 'center',
  },
  startButtonDisabled: {
    opacity: 0.5,
  },
  startButtonText: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '700',
  },

  // Boosis Selection
  boosisGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 24,
    paddingHorizontal: 10,
  },
  boosisCard: {
    width: '45%',
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.lightGray,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  boosisImage: {
    width: 120,
    height: 120,
    marginBottom: 8,
  },
  boosisName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.secondary,
    textAlign: 'center',
  },
  backToStepsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  backToStepsText: {
    fontSize: 16,
    color: colors.secondary,
    fontWeight: '500',
  },

  // Edit Button
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 16,
  },
  editButtonText: {
    fontSize: 14,
    color: colors.secondary,
    fontWeight: '500',
  },

  // Step Counter
  stepCounter: {
    fontSize: 18,
    color: colors.secondary,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
    fontStyle: 'italic',
  },

  // Product Display
  productContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  productImage: {
    width: 100,
    height: 100,
  },

  // Boo Container
  booContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  booImage: {
    width: 200,
    height: 200,
    marginBottom: 16,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.secondary,
    marginBottom: 16,
  },

  // Speech Bubble
  speechBubble: {
    position: 'relative',
    backgroundColor: colors.accent3,
    borderRadius: 20,
    padding: 16,
    paddingHorizontal: 24,
    maxWidth: '85%',
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  speechBubbleArrow: {
    position: 'absolute',
    top: -10,
    left: '50%',
    marginLeft: -10,
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 10,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: colors.accent3,
  },
  booMessage: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.secondary,
    textAlign: 'center',
    fontStyle: 'italic',
  },

  // Navigation Buttons
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    gap: 20,
  },
  blobButton: {
    backgroundColor: 'transparent',
    borderWidth: 4,
    borderColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBlob: {
    width: 70,
    height: 75,
    borderRadius: 4,
    borderTopLeftRadius: 38,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 35,
  },
  applyBlob: {
    width: 120,
    height: 90,
    borderRadius: 4,
    borderTopLeftRadius: 48,
    borderTopRightRadius: 50,
    borderBottomLeftRadius: 42,
    borderBottomRightRadius: 46,
  },
  skipBlob: {
    width: 65,
    height: 70,
    borderRadius: 4,
    borderTopLeftRadius: 35,
    borderTopRightRadius: 30,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 34,
  },
  blobLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.secondary,
  },
  blobPressed: {
    backgroundColor: colors.secondary,
  },
  disabledButton: {
    opacity: 0.3,
    borderColor: colors.gray,
  },

  // Progress Indicator
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.lightGray,
  },
  progressDotActive: {
    backgroundColor: colors.accent1,
    transform: [{ scale: 1.3 }],
  },
  progressDotComplete: {
    backgroundColor: colors.accent2,
  },

  // Choose Your Boosis Button
  chooseBoosisButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginTop: 8,
  },
  chooseBoosisText: {
    fontSize: 16,
    color: colors.secondary,
    fontWeight: '500',
  },

  // Completion
  completionCard: {
    backgroundColor: colors.accent3 + '30',
    borderWidth: 2,
    borderColor: colors.accent3,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    gap: 16,
    marginBottom: 32,
  },
  completionText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
    textAlign: 'center',
  },
  restartButton: {
    backgroundColor: colors.secondary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  restartButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
});
