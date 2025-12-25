// File: app/(tabs)/analysis.tsx
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from 'convex/react';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { api } from '../../convex/_generated/api';
import GifPlayer from '../../components/gifPlayer';
import InteractiveSkinScore, { calculateSkinHealthScore } from '../../components/InteractiveSkinScore';
import SkinInsights from '../../components/SkinInsights';
import WeatherWidget, { WeatherData } from '../../components/weatherWidget';
import { colors } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { GifData, loadAnimatedSequence } from '../utils/gifCreator';


export default function Analysis() {
  const { user, isLoaded } = useUser();
  const userId = user?.id ?? '';
  const { colors: themeColors, isDarkMode } = useTheme();
  const [gifData, setGifData] = useState<GifData | null>(null);
  const [isLoadingGif, setIsLoadingGif] = useState(true);

  // Convex queries for wellness data and skin profile
  const todayEntry = useQuery(api.wellness.getTodayEntry, userId ? { userId } : 'skip');
  const weeklyEntries = useQuery(api.wellness.getWeeklyEntries, userId ? { userId } : 'skip');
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

  // Wellness data from Convex
  const waterIntake = todayEntry?.waterIntake ?? 0;
  const sleepHours = todayEntry?.sleepHours ?? 0;
  const veggiesFruits = todayEntry?.veggiesFruits ?? 0;
  const waterGoal = todayEntry?.waterGoal ?? 8;
  const sleepGoal = todayEntry?.sleepGoal ?? 8;
  const veggiesGoal = todayEntry?.veggiesGoal ?? 5;

  // Real weather data
  const [realWeather, setRealWeather] = useState<WeatherData | null>(null);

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

  const handleWeatherUpdate = useCallback((data: WeatherData) => {
    setRealWeather(data);
  }, []);

  // Calculate skin health score from wellness data
  const skinHealthScore = useMemo(() => {
    // Get skin analysis score from user metadata (if available)
    const lastSkinAnalysis = user?.unsafeMetadata?.lastSkinAnalysis as any;
    const skinAnalysisScore = lastSkinAnalysis?.totalCount === 0 ? 100 :
      lastSkinAnalysis?.totalCount ? Math.max(0, 100 - lastSkinAnalysis.totalCount * 10) : undefined;

    return calculateSkinHealthScore({
      waterIntake,
      waterGoal,
      sleepHours,
      sleepGoal,
      veggiesFruits,
      veggiesGoal,
      skinAnalysisScore,
      regimenCompletion: undefined, // TODO: Get from regimen tracking
    });
  }, [waterIntake, waterGoal, sleepHours, sleepGoal, veggiesFruits, veggiesGoal, user?.unsafeMetadata]);

  // Dynamic skin analysis data based on profile
  const lastAnalysis = useMemo(() => {
    const baumannDescriptions: Record<string, string> = {
      'O': 'Oily',
      'D': 'Dry',
      'OSPT': 'Oily, Sensitive, Pigmented, Tight',
      'OSNT': 'Oily, Sensitive, Non-pigmented, Tight',
      'OSPW': 'Oily, Sensitive, Pigmented, Wrinkle-prone',
      'OSNW': 'Oily, Sensitive, Non-pigmented, Wrinkle-prone',
      'ORPT': 'Oily, Resistant, Pigmented, Tight',
      'ORNT': 'Oily, Resistant, Non-pigmented, Tight',
      'ORPW': 'Oily, Resistant, Pigmented, Wrinkle-prone',
      'ORNW': 'Oily, Resistant, Non-pigmented, Wrinkle-prone',
      'DSPT': 'Dry, Sensitive, Pigmented, Tight',
      'DSNT': 'Dry, Sensitive, Non-pigmented, Tight',
      'DSPW': 'Dry, Sensitive, Pigmented, Wrinkle-prone',
      'DSNW': 'Dry, Sensitive, Non-pigmented, Wrinkle-prone',
      'DRPT': 'Dry, Resistant, Pigmented, Tight',
      'DRNT': 'Dry, Resistant, Non-pigmented, Tight',
      'DRPW': 'Dry, Resistant, Pigmented, Wrinkle-prone',
      'DRNW': 'Dry, Resistant, Non-pigmented, Wrinkle-prone',
    };

    const skinType = skinProfileData?.baumannType
      ? baumannDescriptions[skinProfileData.baumannType] || skinProfileData.baumannType
      : 'Complete assessment to see';

    return {
      date: skinProfileData?.updatedAt
        ? new Date(skinProfileData.updatedAt).toLocaleDateString()
        : 'Not yet assessed',
      skinType,
    };
  }, [skinProfileData]);

  // Load GIF data from AsyncStorage
  useEffect(() => {
    loadGifFromStorage();
  }, []);

  const loadGifFromStorage = async () => {
    try {
      const data = await loadAnimatedSequence();
      if (data) {
        setGifData(data);
      }
    } catch (error) {
      console.error('Error loading GIF:', error);
    } finally {
      setIsLoadingGif(false);
    }
  };

  const handleRetakeAnalysis = () => {
    router.push('/(auth)/camera-capture');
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
      {/* Header with Logo */}
      <Image
        source={require('../../assets/images/Sister-Skincare-Logo-1.png')}
        style={[styles.logo, isDarkMode && { tintColor: '#FFFFFF' }]}
        resizeMode="contain"
      />

      {/* GIF Display Section */}
      {isLoadingGif ? (
        <View style={styles.gifLoadingContainer}>
          <ActivityIndicator size="large" color={themeColors.secondary} />
          <Text style={[styles.loadingText, { color: themeColors.gray }]}>Loading your face scan...</Text>
        </View>
      ) : gifData ? (
        <View style={styles.gifSection}>
          <Text style={[styles.sectionTitle, { color: themeColors.gray }]}>Skincare is self-care 💗</Text>
          <Text style={[styles.sectionSubtitle, { color: themeColors.gray }]}>
            {new Date(gifData.timestamp).toLocaleDateString()}
          </Text>
          <View style={styles.gifPlayerContainer}>
            <GifPlayer 
              gifData={gifData}
              width={280}
              height={373}
              autoPlay={true}
              loop={true}
            />
          </View>
          <TouchableOpacity style={[styles.retakeButton, { backgroundColor: themeColors.secondary }]} onPress={handleRetakeAnalysis}>
            <Ionicons name="reload" size={20} color={themeColors.primary} />
            <Text style={[styles.retakeButtonText, { color: themeColors.primary }]}>Retake Analysis</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.noGifSection}>
          <Ionicons name="camera-outline" size={64} color={themeColors.gray} />
          <Text style={[styles.noGifText, { color: themeColors.gray }]}>No face scan available</Text>
          <TouchableOpacity style={[styles.startButton, { backgroundColor: themeColors.secondary }]} onPress={handleRetakeAnalysis}>
            <Ionicons name="videocam" size={24} color={themeColors.primary} />
            <Text style={[styles.startButtonText, { color: themeColors.primary }]}>Start Face Scan</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Interactive Skin Health Score */}
      <View style={styles.scoreCard}>
        <InteractiveSkinScore baseScore={skinHealthScore} />
        <Text style={[styles.scoreDate, { color: themeColors.gray }]}>Last updated {lastAnalysis.date}</Text>
      </View>

      {/* Retake Skin Assessment Button */}
      <TouchableOpacity style={[styles.secondaryButton, { borderColor: themeColors.secondary }]} onPress={handleRetakeAnalysis}>
        <Ionicons name="refresh" size={20} color={themeColors.secondary} />
        <Text style={[styles.secondaryButtonText, { color: themeColors.secondary }]}>Retake Skin Assessment</Text>
      </TouchableOpacity>

      {/* AI Skin Insights */}
      <View style={styles.insightsSection}>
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
          weeklyData={weeklyEntries ?? []}
          skinProfile={skinProfile}
          useAI={!!skinProfile}
        />
      </View>

      {/* Skin Type */}
      <View style={styles.card}>
        <Text style={[styles.cardTitle, { color: themeColors.secondary }]}>Skin Type</Text>
        <View style={styles.skinTypeBadge}>
          <Text style={[styles.skinTypeText, { color: themeColors.secondary }]}>{lastAnalysis.skinType}</Text>
        </View>
      </View>

      {/* Hidden Weather Widget for data */}
      <View style={styles.hiddenWeather}>
        <WeatherWidget onWeatherUpdate={handleWeatherUpdate} />
      </View>
    </ScrollView>
  );
}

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
    marginBottom: 30,
  },
  
  // GIF Section
  gifSection: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  gifPlayerContainer: {
    marginVertical: 16,
  },
  gifLoadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.gray,
  },
  noGifSection: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 16,
    padding: 40,
    marginBottom: 24,
    alignItems: 'center',
  },
  noGifText: {
    fontSize: 16,
    color: colors.gray,
    marginTop: 16,
    marginBottom: 24,
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  retakeButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 8,
    gap: 8,
  },
  startButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },

  // Cards
  card: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  scoreCard: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
    marginBottom: 16,
    textAlign: 'left',

  },

  // Circular Score
  scoreCircleContainer: {
    marginVertical: 20,
  },
  scoreDate: {
    fontSize: 14,
    color: colors.gray,
    fontStyle: 'italic',
  },

  // Skin Type
  skinTypeBadge: {
    backgroundColor: colors.accent1 + '30',
    borderWidth: 2,
    borderColor: colors.accent1,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    alignSelf: 'flex-start',
  },
  skinTypeText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.secondary,
  },

  // Secondary Button
  secondaryButton: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.secondary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  secondaryButtonText: {
    color: colors.secondary,
    fontSize: 16,
    fontWeight: '600',
  },

  // AI Insights Section
  insightsSection: {
    marginTop: 24,
  },

  // Hidden Weather Widget
  hiddenWeather: {
    position: 'absolute',
    opacity: 0,
    height: 0,
    overflow: 'hidden',
  },

});