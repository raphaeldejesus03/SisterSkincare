// File: components/weatherWidget.tsx
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, AppState, AppStateStatus, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

// Types
export interface WeatherData {
  temperature: number;
  condition: string;
  conditionCode: number;
  uvIndex: number;
  humidity: number;
  icon: string;
  timestamp: number;
}

interface WeatherWidgetProps {
  onWeatherUpdate?: (weather: WeatherData) => void;
}

// Constants
const WEATHER_API_KEY = process.env.EXPO_PUBLIC_WEATHER_API_KEY || '';
const CACHE_KEY = 'sacheau_weather_cache';
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes in milliseconds
const REFRESH_INTERVAL = 30 * 60 * 1000; // 30 minutes

// Weather icon mapping
const getWeatherIcon = (conditionCode: number, icon: string): keyof typeof Ionicons.glyphMap => {
  const isNight = icon.includes('n');

  if (conditionCode >= 200 && conditionCode < 300) return 'thunderstorm-outline';
  if (conditionCode >= 300 && conditionCode < 400) return 'rainy-outline';
  if (conditionCode >= 500 && conditionCode < 600) return 'rainy-outline';
  if (conditionCode >= 600 && conditionCode < 700) return 'snow-outline';
  if (conditionCode >= 700 && conditionCode < 800) return 'cloud-outline';
  if (conditionCode === 800) return isNight ? 'moon-outline' : 'sunny-outline';
  if (conditionCode > 800) return isNight ? 'cloudy-night-outline' : 'partly-sunny-outline';

  return 'sunny-outline';
};

// Map condition code to simple condition string
const getConditionString = (conditionCode: number): string => {
  if (conditionCode >= 200 && conditionCode < 300) return 'thunderstorm';
  if (conditionCode >= 300 && conditionCode < 600) return 'rainy';
  if (conditionCode >= 600 && conditionCode < 700) return 'snow';
  if (conditionCode >= 700 && conditionCode < 800) return 'cloudy';
  if (conditionCode === 800) return 'sunny';
  if (conditionCode > 800) return 'partly-cloudy';
  return 'partly-cloudy';
};

export default function WeatherWidget({ onWeatherUpdate }: WeatherWidgetProps) {
  const { colors: themeColors } = useTheme();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Bounce animation
  const bounceAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (weather) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(bounceAnim, {
            toValue: -4,
            duration: 1500,
            useNativeDriver: true,
          }),
          Animated.timing(bounceAnim, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [weather, bounceAnim]);

  // Notify parent when weather updates
  useEffect(() => {
    if (weather && onWeatherUpdate) {
      onWeatherUpdate(weather);
    }
  }, [weather, onWeatherUpdate]);

  // Load cached weather data
  const loadCachedWeather = async (): Promise<WeatherData | null> => {
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEY);
      if (cached) {
        const data = JSON.parse(cached) as WeatherData;
        const now = Date.now();
        if (now - data.timestamp < CACHE_DURATION) {
          return data;
        }
      }
    } catch (err) {
      console.log('Cache read error:', err);
    }
    return null;
  };

  // Save weather data to cache
  const cacheWeather = async (data: WeatherData): Promise<void> => {
    try {
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch (err) {
      console.log('Cache write error:', err);
    }
  };

  // Fetch weather from API
  const fetchWeather = useCallback(async (latitude: number, longitude: number): Promise<void> => {
    try {
      // Fetch current weather
      const weatherResponse = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${WEATHER_API_KEY}`
      );

      if (!weatherResponse.ok) {
        throw new Error(`Weather API request failed: ${weatherResponse.status}`);
      }

      const weatherData = await weatherResponse.json();

      // Fetch UV index
      const uvResponse = await fetch(
        `https://api.openweathermap.org/data/2.5/uvi?lat=${latitude}&lon=${longitude}&appid=${WEATHER_API_KEY}`
      );

      let uvIndex = 0;
      if (uvResponse.ok) {
        const uvData = await uvResponse.json();
        uvIndex = uvData.value || 0;
      }

      const newWeather: WeatherData = {
        temperature: Math.round(weatherData.main.temp),
        condition: getConditionString(weatherData.weather[0].id),
        conditionCode: weatherData.weather[0].id,
        uvIndex: Math.round(uvIndex),
        humidity: weatherData.main.humidity,
        icon: weatherData.weather[0].icon,
        timestamp: Date.now(),
      };

      setWeather(newWeather);
      await cacheWeather(newWeather);
      setError(null);
    } catch (err) {
      console.error('Weather fetch error:', err);
      const cached = await loadCachedWeather();
      if (cached) {
        setWeather(cached);
        setError('Using cached data');
      } else {
        setError('Unable to fetch weather');
      }
    }
  }, []);

  // Get location and fetch weather
  const refreshWeather = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);

      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        setError('Location permission denied');
        const cached = await loadCachedWeather();
        if (cached) {
          setWeather(cached);
        }
        setLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      await fetchWeather(location.coords.latitude, location.coords.longitude);
    } catch (err) {
      console.error('Location error:', err);
      setError('Unable to get location');
      const cached = await loadCachedWeather();
      if (cached) {
        setWeather(cached);
      }
    } finally {
      setLoading(false);
    }
  }, [fetchWeather]);

  // Initial load and setup refresh interval
  useEffect(() => {
    loadCachedWeather().then((cached) => {
      if (cached) {
        setWeather(cached);
        setLoading(false);
      }
      refreshWeather();
    });

    const intervalId = setInterval(refreshWeather, REFRESH_INTERVAL);
    return () => clearInterval(intervalId);
  }, [refreshWeather]);

  // Refresh when app comes to foreground
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus): void => {
      if (nextAppState === 'active') {
        refreshWeather();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [refreshWeather]);

  // Loading state
  if (loading && !weather) {
    return (
      <View style={[localStyles.compactContainer, { backgroundColor: themeColors.secondary + '10' }]}>
        <ActivityIndicator size="small" color={themeColors.gray} />
      </View>
    );
  }

  // Error state with no cached data
  if (error && !weather) {
    return (
      <View style={[localStyles.compactContainer, { backgroundColor: themeColors.secondary + '10' }]}>
        <Ionicons name="cloud-offline-outline" size={24} color={themeColors.gray} />
      </View>
    );
  }

  if (!weather) return null;

  const weatherIcon = getWeatherIcon(weather.conditionCode, weather.icon);

  return (
    <Animated.View style={[localStyles.compactContainer, { backgroundColor: themeColors.secondary + '10', transform: [{ translateY: bounceAnim }] }]}>
      <Ionicons name={weatherIcon} size={28} color={themeColors.secondary} />
      <Text style={[localStyles.compactTemp, { color: themeColors.secondary }]}>{weather.temperature}°C</Text>
    </Animated.View>
  );
}

const localStyles = StyleSheet.create({
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.secondary + '10',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  compactTemp: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.secondary,
    marginLeft: 6,
  },
});