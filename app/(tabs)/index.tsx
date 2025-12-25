// File: app/(tabs)/index.tsx
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from 'convex/react';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';
import Svg, { Circle } from 'react-native-svg';
import { api } from '../../convex/_generated/api';
import { colors } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import SkinInsights from '../../components/SkinInsights';
import WeatherWidget, { WeatherData } from '../../components/weatherWidget';

export default function Dashboard() {
  const { user, isLoaded } = useUser();
  const userId = user?.id ?? '';
  const { colors: themeColors, isDarkMode } = useTheme();

  // Time range state for overview
  const [overviewDays, setOverviewDays] = useState<1 | 3 | 7 | 30>(7);
  const [showTimeRangePicker, setShowTimeRangePicker] = useState(false);

  // Convex queries
  const todayEntry = useQuery(api.wellness.getTodayEntry, userId ? { userId } : 'skip');
  const entriesByDays = useQuery(api.wellness.getEntriesByDays, userId ? { userId, days: overviewDays } : 'skip');
  const skinProfileData = useQuery(api.skinProfile.getSkinProfile, userId ? { userId } : 'skip');

  // Transform skin profile for SkinInsights component
  const skinProfile = useMemo(() => {
    if (!skinProfileData) return null;
    return {
      baumannType: skinProfileData.baumannType,
      fitzpatrickType: skinProfileData.fitzpatrickType,
      skinConcerns: skinProfileData.skinConcerns || [],
      primaryGoals: skinProfileData.primaryGoals || [],
      productSensitivity: skinProfileData.productSensitivity,
      diagnosedConditions: skinProfileData.diagnosedConditions || [],
      age: skinProfileData.age,
      location: skinProfileData.location,
    };
  }, [skinProfileData]);

  // Convex mutations
  const incrementWater = useMutation(api.wellness.incrementWater);
  const incrementSleep = useMutation(api.wellness.incrementSleep);
  const addVeggieEntry = useMutation(api.wellness.addVeggieEntry);
  const updateGoal = useMutation(api.wellness.updateGoal);

  // Derived state from Convex
  const waterIntake = todayEntry?.waterIntake ?? 0;
  const sleepHours = todayEntry?.sleepHours ?? 0;
  const veggiesFruits = todayEntry?.veggiesFruits ?? 0;
  const waterGoal = todayEntry?.waterGoal ?? 8;
  const sleepGoal = todayEntry?.sleepGoal ?? 8;
  const veggiesGoal = todayEntry?.veggiesGoal ?? 5;
  const veggiesList = todayEntry?.veggiesList ?? [];

  // Wellness data from Convex based on selected time range
  const overviewData = entriesByDays ?? [];

  // Time range options
  const timeRangeOptions = [
    { value: 1, label: 'Past Day' },
    { value: 3, label: 'Past 3 Days' },
    { value: 7, label: 'Past Week' },
    { value: 30, label: 'Past Month' },
  ];

  const getTimeRangeLabel = () => {
    return timeRangeOptions.find(opt => opt.value === overviewDays)?.label ?? 'Past Week';
  };

  // Edit goal modal state
  const [showEditGoal, setShowEditGoal] = useState(false);
  const [editingGoalType, setEditingGoalType] = useState<'water' | 'sleep' | 'veggies' | null>(null);
  const [tempGoalValue, setTempGoalValue] = useState('');

  const [showVeggiesLog, setShowVeggiesLog] = useState(false);
  const [veggiesNote, setVeggiesNote] = useState('');

  // Double tap detection for veggies card
  const lastVeggiesTap = useRef<number>(0);
  const singleTapTimer = useRef<NodeJS.Timeout | null>(null);

  // Confetti ref and previous values tracking
  const confettiRef = useRef<any>(null);
  const prevWaterIntake = useRef<number>(0);
  const prevSleepHours = useRef<number>(0);
  const prevVeggiesFruits = useRef<number>(0);

  // Real weather data from WeatherWidget
  const [realWeather, setRealWeather] = useState<WeatherData | null>(null);

  // Weather data for components (use real data if available, fallback to defaults)
  const weather = realWeather ? {
    temp: realWeather.temperature,
    condition: realWeather.condition,
    uvIndex: realWeather.uvIndex,
    humidity: realWeather.humidity,
  } : {
    temp: 18,
    condition: 'partly-cloudy',
    uvIndex: 3,
    humidity: 50,
  };

  // Handle weather updates from WeatherWidget
  const handleWeatherUpdate = useCallback((data: WeatherData) => {
    setRealWeather(data);
  }, []);

  // Trigger confetti when a goal is reached
  useEffect(() => {
    // Check if water goal was just reached
    const waterJustReached = prevWaterIntake.current < waterGoal && waterIntake >= waterGoal;
    // Check if sleep goal was just reached
    const sleepJustReached = prevSleepHours.current < sleepGoal && sleepHours >= sleepGoal;
    // Check if veggies goal was just reached
    const veggiesJustReached = prevVeggiesFruits.current < veggiesGoal && veggiesFruits >= veggiesGoal;

    // Trigger confetti if any goal was just reached
    if (waterJustReached || sleepJustReached || veggiesJustReached) {
      confettiRef.current?.start();
    }

    // Update previous values
    prevWaterIntake.current = waterIntake;
    prevSleepHours.current = sleepHours;
    prevVeggiesFruits.current = veggiesFruits;
  }, [waterIntake, sleepHours, veggiesFruits, waterGoal, sleepGoal, veggiesGoal]);

  const handleWaterTap = async () => {
    if (userId) {
      await incrementWater({ userId });
    }
  };

  const handleSleepTap = async () => {
    if (userId) {
      await incrementSleep({ userId });
    }
  };

  const handleVeggiesTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;

    if (now - lastVeggiesTap.current < DOUBLE_TAP_DELAY) {
      if (singleTapTimer.current) {
        clearTimeout(singleTapTimer.current);
        singleTapTimer.current = null;
      }
      router.push('/todays-log');
    } else {
      singleTapTimer.current = setTimeout(() => {
        setShowVeggiesLog(true);
      }, DOUBLE_TAP_DELAY);
    }
    lastVeggiesTap.current = now;
  };

  const handleSaveVeggiesNote = async () => {
    if (veggiesNote.trim() && userId) {
      await addVeggieEntry({ userId, veggieNote: veggiesNote.trim() });
      setVeggiesNote('');
    }
    setShowVeggiesLog(false);
  };

  // Long press handlers to edit goals
  const handleLongPressWater = () => {
    setEditingGoalType('water');
    setTempGoalValue(waterGoal.toString());
    setShowEditGoal(true);
  };

  const handleLongPressSleep = () => {
    setEditingGoalType('sleep');
    setTempGoalValue(sleepGoal.toString());
    setShowEditGoal(true);
  };

  const handleLongPressVeggies = () => {
    setEditingGoalType('veggies');
    setTempGoalValue(veggiesGoal.toString());
    setShowEditGoal(true);
  };

  const handleSaveGoal = async () => {
    const newGoal = parseInt(tempGoalValue, 10);
    if (!isNaN(newGoal) && newGoal > 0 && editingGoalType && userId) {
      await updateGoal({ userId, goalType: editingGoalType, goalValue: newGoal });
    }
    setShowEditGoal(false);
    setEditingGoalType(null);
    setTempGoalValue('');
  };

  const getGoalModalTitle = () => {
    switch (editingGoalType) {
      case 'water': return 'Set Water Goal';
      case 'sleep': return 'Set Sleep Goal';
      case 'veggies': return 'Set Veggies & Fruits Goal';
      default: return 'Set Goal';
    }
  };

  const getGoalUnit = () => {
    switch (editingGoalType) {
      case 'water': return 'glasses';
      case 'sleep': return 'hours';
      case 'veggies': return 'servings';
      default: return '';
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const getUVRecommendation = () => {
    if (weather.uvIndex >= 8) return 'Very High - SPF 50+ required';
    if (weather.uvIndex >= 6) return 'High - SPF 30+ recommended';
    if (weather.uvIndex >= 3) return 'Moderate - SPF 15+ suggested';
    return 'Low - Minimal protection needed';
  };

  if (!isLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.primary }]} contentContainerStyle={styles.content}>
      {/* Logo */}
      <Image
        source={require('../../assets/images/Sister-Skincare-Logo-1.png')}
        style={[styles.logo, isDarkMode && { tintColor: '#FFFFFF' }]}
        resizeMode="contain"
      />

      {/* Greeting + Weather */}
      <View style={styles.greetingSection}>
        <View style={styles.greetingLeft}>
          <Text style={[styles.greeting, { color: themeColors.secondary }]}>{getGreeting()},</Text>
          <Text style={[styles.userName, { color: themeColors.secondary }]}>{user?.firstName || 'there'}!</Text>
        </View>
        <WeatherWidget onWeatherUpdate={handleWeatherUpdate} />
      </View>

      {/* UV Index */}
      <View style={styles.uvCard}>
        <View style={styles.uvHeader}>
          <View style={styles.iconWithShadow}>
            <Ionicons name="sunny" size={20} color={colors.accent3} />
          </View>
          <Text style={[styles.uvTitle, { color: themeColors.secondary }]}>UV Index: {weather.uvIndex}</Text>
        </View>
        <Text style={[styles.uvRecommendation, { color: themeColors.secondary }]}>{getUVRecommendation()}</Text>
      </View>

      {/* Daily Trackers - Stacked Circles */}
      <View style={styles.trackersSection}>
        <Text style={[styles.sectionTitle, { color: themeColors.secondary }]}>Daily Wellness</Text>

        {/* Water Intake Circle */}
        <Pressable
          style={({ pressed }) => [styles.trackerCard, pressed && styles.trackerCardPressed]}
          onPress={handleWaterTap}
          onLongPress={handleLongPressWater}
          delayLongPress={500}
        >
          <View style={styles.trackerContent}>
            <View style={styles.trackerInfo}>
              <View style={styles.trackerHeader}>
                <View style={styles.iconWithShadow}>
                  <Ionicons name="water" size={24} color={colors.accent1} />
                </View>
                <Text style={[styles.trackerTitle, { color: themeColors.secondary }]}>Water Intake</Text>
              </View>
              <Text style={[styles.trackerSubtitle, { color: themeColors.gray }]}>
                {waterIntake} of {waterGoal} glasses
              </Text>
              <Text style={[styles.trackerHint, { color: themeColors.gray }]}>Tap to add | Hold to edit goal</Text>
            </View>
            <CircularProgress
              score={(waterIntake / waterGoal) * 100}
              displayValue={waterIntake}
              maxValue={waterGoal}
              color={colors.accent1}
              size={100}
              textColor={themeColors.secondary}
              secondaryTextColor={themeColors.gray}
            />
          </View>
        </Pressable>

        {/* Sleep Circle */}
        <Pressable
          style={({ pressed }) => [styles.trackerCard, pressed && styles.trackerCardPressed]}
          onPress={handleSleepTap}
          onLongPress={handleLongPressSleep}
          delayLongPress={500}
        >
          <View style={styles.trackerContent}>
            <View style={styles.trackerInfo}>
              <View style={styles.trackerHeader}>
                <View style={styles.iconWithShadow}>
                  <Ionicons name="moon" size={24} color={colors.accent3} />
                </View>
                <Text style={[styles.trackerTitle, { color: themeColors.secondary }]}>Sleep</Text>
              </View>
              <Text style={[styles.trackerSubtitle, { color: themeColors.gray }]}>
                {sleepHours} of {sleepGoal} hours
              </Text>
              <Text style={[styles.trackerHint, { color: themeColors.gray }]}>Tap to add | Hold to edit goal</Text>
            </View>
            <CircularProgress
              score={(sleepHours / sleepGoal) * 100}
              displayValue={sleepHours}
              maxValue={sleepGoal}
              color={colors.accent3}
              size={100}
              textColor={themeColors.secondary}
              secondaryTextColor={themeColors.gray}
            />
          </View>
        </Pressable>

        {/* Veggies & Fruits Circle */}
        <Pressable
          style={({ pressed }) => [styles.trackerCard, pressed && styles.trackerCardPressed]}
          onPress={handleVeggiesTap}
          onLongPress={handleLongPressVeggies}
          delayLongPress={500}
        >
          <View style={styles.trackerContent}>
            <View style={styles.trackerInfo}>
              <View style={styles.trackerHeader}>
                <View style={styles.iconWithShadow}>
                  <Ionicons name="nutrition" size={24} color={colors.accent2} />
                </View>
                <Text style={[styles.trackerTitle, { color: themeColors.secondary }]}>Veggies & Fruits</Text>
              </View>
              <Text style={[styles.trackerSubtitle, { color: themeColors.gray }]}>
                {veggiesFruits} of {veggiesGoal} servings
              </Text>
              <Text style={[styles.trackerHint, { color: themeColors.gray }]}>Tap to log | Double tap for full log</Text>
            </View>
            <CircularProgress
              score={(veggiesFruits / veggiesGoal) * 100}
              displayValue={veggiesFruits}
              maxValue={veggiesGoal}
              color={colors.accent2}
              size={100}
              textColor={themeColors.secondary}
              secondaryTextColor={themeColors.gray}
            />
          </View>
        </Pressable>

        {/* Veggies Log List */}
        {veggiesList.length > 0 && (
          <View style={styles.veggiesLogList}>
            <Text style={[styles.veggiesLogTitle, { color: themeColors.secondary }]}>Todays Log:</Text>
            {veggiesList.map((item, index) => (
              <View key={index} style={styles.veggiesLogItem}>
                <View style={styles.iconWithShadow}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.accent3} />
                </View>
                <Text style={[styles.veggiesLogText, { color: themeColors.secondary }]}>{item}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Wellness Overview Bar Chart with Time Range Picker */}
      <View style={styles.chartSection}>
        <View style={styles.overviewHeader}>
          <Text style={[styles.sectionTitle, { color: themeColors.secondary }]}>Wellness Overview</Text>
          <TouchableOpacity
            style={styles.timeRangeButton}
            onPress={() => setShowTimeRangePicker(true)}
          >
            <Text style={[styles.timeRangeButtonText, { color: themeColors.secondary }]}>{getTimeRangeLabel()}</Text>
            <Ionicons name="chevron-down" size={16} color={themeColors.secondary} />
          </TouchableOpacity>
        </View>
        <WeeklyBarChart data={overviewData} daysCount={overviewDays} />
      </View>

    {/* Regimen */}
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Ionicons name="checkmark" size={20} color={themeColors.secondary} />
        <Text style={[styles.cardTitle, { color: themeColors.secondary }]}>Today's Regimen</Text>
      </View>
      <TouchableOpacity
        style={styles.regimenButton}
        onPress={() => router.push('/(tabs)/regimen')}
      >
        <Ionicons name="chevron-back" size={20} color={themeColors.secondary} />
        <Text style={[styles.regimenButtonText, { color: themeColors.secondary }]}>💗 Take care of Boosis 💗</Text>
        <Ionicons name="chevron-forward" size={20} color={themeColors.secondary} />
      </TouchableOpacity>
    </View>

      {/* Skin Analysis */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconWithShadow}>
            <Ionicons name="analytics" size={20} color={themeColors.secondary} />
          </View>
          <Text style={[styles.cardTitle, { color: themeColors.secondary }]}>Skin Analysis</Text>
        </View>
        <TouchableOpacity
          style={styles.analysisButton}
          onPress={() => router.push('/(tabs)/analysis')}
        >
          <View style={styles.iconWithShadow}>
            <Ionicons name="camera" size={24} color={colors.primary} />
          </View>
          <Text style={styles.analysisButtonText}>Start Face Scan</Text>
        </TouchableOpacity>
      </View>

      {/* AI Skin Insights */}
      <SkinInsights
        wellness={{
          waterIntake,
          waterGoal,
          sleepHours,
          sleepGoal,
          veggiesFruits,
          veggiesGoal,
        }}
        weather={weather}
        weeklyData={overviewData}
        skinProfile={skinProfile}
        useAI={!!skinProfile}
      />

      {/* Veggies Log Modal */}
      <Modal
        visible={showVeggiesLog}
        transparent
        animationType="slide"
        onRequestClose={() => setShowVeggiesLog(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.primary }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeColors.secondary }]}>Log Your Fruits & Veggies</Text>
              <TouchableOpacity onPress={() => setShowVeggiesLog(false)}>
                <View style={styles.iconWithShadow}>
                  <Ionicons name="close" size={24} color={themeColors.secondary} />
                </View>
              </TouchableOpacity>
            </View>
            
            <TextInput
              style={[styles.modalInput, { color: themeColors.secondary }]}
              placeholder="e.g., Apple, Spinach salad, Carrot sticks..."
              placeholderTextColor={themeColors.gray}
              value={veggiesNote}
              onChangeText={setVeggiesNote}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary, { borderColor: themeColors.secondary }]}
                onPress={() => {
                  setVeggiesNote('');
                  setShowVeggiesLog(false);
                }}
              >
                <Text style={[styles.modalButtonTextSecondary, { color: themeColors.secondary }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary, { backgroundColor: themeColors.secondary }]}
                onPress={handleSaveVeggiesNote}
              >
                <Text style={[styles.modalButtonTextPrimary, { color: themeColors.primary }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Goal Modal */}
      <Modal
        visible={showEditGoal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditGoal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: themeColors.primary }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: themeColors.secondary }]}>{getGoalModalTitle()}</Text>
              <TouchableOpacity onPress={() => setShowEditGoal(false)}>
                <View style={styles.iconWithShadow}>
                  <Ionicons name="close" size={24} color={themeColors.secondary} />
                </View>
              </TouchableOpacity>
            </View>

            <Text style={[styles.goalInputLabel, { color: themeColors.gray }]}>
              Enter your daily goal ({getGoalUnit()}):
            </Text>

            <TextInput
              style={[styles.goalInput, { color: themeColors.secondary }]}
              placeholder="Enter goal"
              placeholderTextColor={themeColors.gray}
              value={tempGoalValue}
              onChangeText={setTempGoalValue}
              keyboardType="number-pad"
              maxLength={2}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonSecondary, { borderColor: themeColors.secondary }]}
                onPress={() => {
                  setTempGoalValue('');
                  setShowEditGoal(false);
                }}
              >
                <Text style={[styles.modalButtonTextSecondary, { color: themeColors.secondary }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalButton, styles.modalButtonPrimary, { backgroundColor: themeColors.secondary }]}
                onPress={handleSaveGoal}
              >
                <Text style={[styles.modalButtonTextPrimary, { color: themeColors.primary }]}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Time Range Picker Modal */}
      <Modal
        visible={showTimeRangePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowTimeRangePicker(false)}
      >
        <Pressable
          style={styles.pickerOverlay}
          onPress={() => setShowTimeRangePicker(false)}
        >
          <View style={[styles.pickerContent, { backgroundColor: themeColors.primary }]}>
            <Text style={[styles.pickerTitle, { color: themeColors.secondary }]}>Select Time Range</Text>
            {timeRangeOptions.map((option) => (
              <TouchableOpacity
                key={option.value}
                style={[
                  styles.pickerOption,
                  overviewDays === option.value && [styles.pickerOptionSelected, { backgroundColor: themeColors.secondary }],
                ]}
                onPress={() => {
                  setOverviewDays(option.value as 1 | 3 | 7 | 30);
                  setShowTimeRangePicker(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerOptionText,
                    { color: themeColors.secondary },
                    overviewDays === option.value && [styles.pickerOptionTextSelected, { color: themeColors.primary }],
                  ]}
                >
                  {option.label}
                </Text>
                {overviewDays === option.value && (
                  <Ionicons name="checkmark" size={20} color={themeColors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </Pressable>
      </Modal>

      {/* Confetti Animation */}
      <ConfettiCannon
        ref={confettiRef}
        count={200}
        origin={{ x: -10, y: 0 }}
        autoStart={false}
        fadeOut={true}
        fallSpeed={3000}
        explosionSpeed={350}
        colors={[colors.accent1, colors.accent2, colors.accent3, colors.secondary, '#FF69B4', '#FFD700']}
      />
    </ScrollView>
  );
}

// Animated Weather Icon Component
const AnimatedWeatherIcon = ({ condition }: { condition: string }) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const bounceAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    if (condition === 'sunny') {
      // Pulsing sun animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();
      
      // Rotating sun rays
      Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 10000,
          useNativeDriver: true,
        })
      ).start();
    } else if (condition === 'rain' || condition === 'rainy') {
      // Bouncing rain animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(bounceAnim, {
            toValue: 5,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(bounceAnim, {
            toValue: 0,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else if (condition === 'partly-cloudy' || condition === 'cloudy') {
      // Floating cloud animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(bounceAnim, {
            toValue: -3,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(bounceAnim, {
            toValue: 3,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else if (condition === 'snow' || condition === 'snowy') {
      // Swaying snow animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(bounceAnim, {
            toValue: -4,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(bounceAnim, {
            toValue: 4,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [condition]);

  const rotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const getIconName = () => {
    switch (condition) {
      case 'sunny':
        return 'sunny';
      case 'rain':
      case 'rainy':
        return 'rainy';
      case 'cloudy':
        return 'cloudy';
      case 'partly-cloudy':
        return 'partly-sunny';
      case 'snow':
      case 'snowy':
        return 'snow';
      default:
        return 'partly-sunny';
    }
  };

  const getIconColor = () => {
    switch (condition) {
      case 'sunny':
        return colors.accent3; // Yellow
      case 'rain':
      case 'rainy':
        return colors.accent1; // Blue
      case 'cloudy':
      case 'partly-cloudy':
        return colors.gray; // Gray
      case 'snow':
      case 'snowy':
        return colors.accent1; // Light blue
      default:
        return colors.accent3;
    }
  };

  if (condition === 'sunny') {
    return (
      <View style={styles.iconWithShadow}>
        <Animated.View style={{ transform: [{ scale: pulseAnim }, { rotate: rotation }] }}>
          <Ionicons name={getIconName()} size={32} color={getIconColor()} />
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.iconWithShadow}>
      <Animated.View style={{ transform: [{ translateY: bounceAnim }] }}>
        <Ionicons name={getIconName()} size={32} color={getIconColor()} />
      </Animated.View>
    </View>
  );
};

// Weekly Bar Chart Component
const WeeklyBarChart = ({ data, daysCount = 7 }: { data: { day: string; water: number; sleep: number; veggies: number }[], daysCount?: number }) => {
  const maxValue = 8; // Maximum value for normalization
  const [isVisible, setIsVisible] = useState(false);

  const handleLayout = (event: any) => {
    setIsVisible(true);
  };

  // For monthly view, show every 5th label to avoid crowding
  const shouldShowLabel = (index: number) => {
    if (daysCount <= 7) return true;
    if (daysCount === 30) {
      return index === 0 || index === 6 || index === 13 || index === 20 || index === 29;
    }
    return true;
  };

  // Adjust bar width based on number of days
  const getBarWidth = () => {
    if (daysCount <= 3) return 20;
    if (daysCount <= 7) return 14;
    return 6;
  };

  return (
    <View style={styles.chartContainer} onLayout={handleLayout}>
      {/* Legend */}
      <View style={styles.chartLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.accent1 }]} />
          <Text style={styles.legendText}>Water</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.accent3 }]} />
          <Text style={styles.legendText}>Sleep</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.accent2 }]} />
          <Text style={styles.legendText}>Veggies</Text>
        </View>
      </View>

      {/* Chart */}
      <ScrollView
        horizontal={daysCount > 7}
        showsHorizontalScrollIndicator={daysCount > 7}
        contentContainerStyle={daysCount > 7 ? styles.chartGridScrollable : undefined}
      >
        <View style={[styles.chartGrid, daysCount > 7 && { width: daysCount * 25 }]}>
          {data.map((dayData, index) => (
            <View key={index} style={[styles.chartColumn, daysCount > 7 && { width: 25 }]}>
              <View style={styles.barsContainer}>
                <AnimatedBar
                  value={dayData.water}
                  maxValue={maxValue}
                  color={colors.accent1}
                  delay={isVisible ? Math.min(index * 50, 500) : 0}
                  shouldAnimate={isVisible}
                  barWidth={getBarWidth()}
                />
                <AnimatedBar
                  value={dayData.sleep}
                  maxValue={maxValue}
                  color={colors.accent3}
                  delay={isVisible ? Math.min(index * 50 + 25, 525) : 0}
                  shouldAnimate={isVisible}
                  barWidth={getBarWidth()}
                />
                <AnimatedBar
                  value={dayData.veggies}
                  maxValue={5}
                  color={colors.accent2}
                  delay={isVisible ? Math.min(index * 50 + 50, 550) : 0}
                  shouldAnimate={isVisible}
                  barWidth={getBarWidth()}
                />
              </View>
              <Text style={[
                styles.chartDayLabel,
                daysCount > 7 && styles.chartDayLabelSmall,
                !shouldShowLabel(index) && { opacity: 0 }
              ]}>
                {dayData.day}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

// Animated Bar Component
const AnimatedBar = ({
  value,
  maxValue,
  color,
  delay,
  shouldAnimate,
  barWidth = 14,
}: {
  value: number;
  maxValue: number;
  color: string;
  delay: number;
  shouldAnimate: boolean;
  barWidth?: number;
}) => {
  const animatedHeight = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (shouldAnimate) {
      Animated.timing(animatedHeight, {
        toValue: value,
        duration: 1000,
        delay,
        useNativeDriver: false,
      }).start();
    }
  }, [value, delay, shouldAnimate]);

  const heightPercentage = animatedHeight.interpolate({
    inputRange: [0, maxValue],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.barWrapper, { width: barWidth }]}>
      <Animated.View
        style={[
          styles.bar,
          {
            height: heightPercentage,
            backgroundColor: color,
            borderWidth: barWidth > 10 ? 2 : 1,
            borderColor: colors.secondary,
          }
        ]}
      />
    </View>
  );
};

// Circular Progress Component (same as Analysis page)
const CircularProgress = ({
  score,
  displayValue,
  maxValue,
  color,
  size = 100,
  textColor,
  secondaryTextColor,
}: {
  score: number;
  displayValue: number;
  maxValue: number;
  color: string;
  size?: number;
  textColor?: string;
  secondaryTextColor?: string;
}) => {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  
  const animatedScore = useRef(new Animated.Value(0)).current;
  const [animatedDisplay, setAnimatedDisplay] = useState(0);

  useEffect(() => {
    animatedScore.setValue(0);
    
    Animated.timing(animatedScore, {
      toValue: score,
      duration: 1500,
      useNativeDriver: false,
    }).start();

    animatedScore.addListener(({ value }) => {
      const newDisplay = Math.round((value / 100) * maxValue);
      setAnimatedDisplay(newDisplay);
    });

    return () => {
      animatedScore.removeAllListeners();
    };
  }, [score, maxValue]);

  const strokeDashoffset = animatedScore.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0],
  });

  const AnimatedCircle = Animated.createAnimatedComponent(Circle);

  return (
    <View style={styles.circleWithShadow}>
      <View style={{ position: 'relative', width: size, height: size }}>
        <Svg width={size} height={size}>
          {/* Black outline circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius + 1}
            stroke={textColor || colors.secondary}
            strokeWidth={2}
            fill="none"
          />
          {/* Background circle */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={colors.lightGray}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Animated progress circle */}
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </Svg>
        <View style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <Text style={[styles.circleNumber, { fontSize: size / 3, color: textColor || colors.secondary }]}>
            {animatedDisplay}
          </Text>
          <Text style={[styles.circleMax, { fontSize: size / 8, color: secondaryTextColor || colors.gray }]}>
            /{maxValue}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  content: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 200,
    height: 90,
    alignSelf: 'center',
    marginBottom: 20,
  },

  // Greeting Section
  greetingSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  greetingLeft: {
    flex: 1,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '300',
    color: colors.secondary,
  },
  userName: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.secondary,
  },
  weatherWidget: {
    alignItems: 'center',
    backgroundColor: colors.secondary + '10',
    padding: 12,
    borderRadius: 12,
  },
  weatherTemp: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.secondary,
    marginTop: 4,
  },

  // UV Card
  uvCard: {
    backgroundColor: colors.accent3 + '20',
    borderWidth: 1,
    borderColor: colors.accent3,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  uvHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  uvTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.secondary,
  },
  uvRecommendation: {
    fontSize: 14,
    color: colors.secondary,
    fontStyle: 'italic',
  },

  // Trackers Section
  trackersSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  trackerCard: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  trackerCardPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.98 }],
  },
  trackerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trackerInfo: {
    flex: 1,
  },
  trackerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  iconWithShadow: {
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 2,
    elevation: 4,
  },
  trackerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
  },
  trackerSubtitle: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: 4,
  },
  trackerHint: {
    fontSize: 12,
    color: colors.gray,
    fontStyle: 'italic',
  },

  // Circle Progress
  circleNumber: {
    fontWeight: '700',
    color: colors.secondary,
  },
  circleMax: {
    color: colors.gray,
    fontWeight: '600',
  },

  // Veggies Log
  veggiesLogList: {
    backgroundColor: colors.accent2 + '10',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  veggiesLogTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
    marginBottom: 12,
  },
  veggiesLogItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  veggiesLogText: {
    fontSize: 14,
    color: colors.secondary,
  },

  // Cards
  card: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
    fontStyle: 'italic',
  },

  // Regimen Button
  regimenButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.secondary + '20',
    padding: 16,
    borderRadius: 8,
  },
  regimenButtonText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.secondary,
        fontStyle: 'italic',

  },

  // Analysis Button
  analysisButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.secondary,
    padding: 16,
    borderRadius: 8,
    gap: 8,
  },
  analysisButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.primary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    minHeight: 300,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.secondary,
  },
  modalInput: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.secondary,
    minHeight: 120,
    marginBottom: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.secondary,
  },
  modalButtonPrimary: {
    backgroundColor: colors.secondary,
  },
  modalButtonTextSecondary: {
    color: colors.secondary,
    fontSize: 16,
    fontWeight: '600',
  },
  modalButtonTextPrimary: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },

  // Weekly Chart
  chartSection: {
    marginBottom: 24,
  },
  chartContainer: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 16,
    padding: 20,
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: '500',
  },
  chartGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 180,
    paddingTop: 20,
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    height: '85%',
    gap: 3,
  },
  barWrapper: {
    width: 14, // Wider bars (was 8)
    height: '100%',
    justifyContent: 'flex-end',
    backgroundColor: colors.lightGray + '40',
    borderRadius: 6,
    overflow: 'hidden',
  },
  bar: {
    width: '100%',
    borderRadius: 5,
  },
  chartDayLabel: {
    fontSize: 11,
    color: colors.gray,
    fontWeight: '600',
    marginTop: 8,
  },
  chartDayLabelSmall: {
    fontSize: 8,
  },
  chartGridScrollable: {
    paddingRight: 20,
  },

  // Overview Header with Time Range Picker
  overviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  timeRangeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondary + '15',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  timeRangeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
  },

  // Time Range Picker Modal
  pickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pickerContent: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 20,
    width: '80%',
    maxWidth: 300,
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.secondary,
    marginBottom: 16,
    textAlign: 'center',
  },
  pickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 8,
  },
  pickerOptionSelected: {
    backgroundColor: colors.secondary,
  },
  pickerOptionText: {
    fontSize: 16,
    color: colors.secondary,
    fontWeight: '500',
  },
  pickerOptionTextSelected: {
    color: colors.primary,
    fontWeight: '600',
  },

  // Goal Input
  goalInputLabel: {
    fontSize: 14,
    color: colors.gray,
    marginBottom: 12,
  },
  goalInput: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 12,
    padding: 16,
    fontSize: 24,
    fontWeight: '700',
    color: colors.secondary,
    textAlign: 'center',
    marginBottom: 20,
  },

  // Shadows
  circleWithShadow: {
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
});