// File: contexts/ThemeContext.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';

// Base colors that don't change
const baseColors = {
  accent1: '#94D5EA', // Blue
  accent2: '#FCC198', // Peach/Orange
  accent3: '#EBD989', // Yellow
  green: '#00C853',
  purple: '#9C27B0',
  success: '#10B981',
  error: '#EF4444',
};

// Light mode colors
export const lightColors = {
  ...baseColors,
  primary: '#E1E0DC',
  secondary: '#2E3326',
  white: '#ffffff',
  gray: '#73756eff',
  lightGray: '#ced8ceff',
  text: '#2E3326',
  card: '#ffffff',
  background: '#E1E0DC',
};

// Dark mode colors
export const darkColors = {
  ...baseColors,
  primary: '#1A1A1A',
  secondary: '#E1E0DC',
  white: '#2A2A2A',
  gray: '#9CA3AF',
  lightGray: '#3A3A3A',
  text: '#E1E0DC',
  card: '#2A2A2A',
  background: '#1A1A1A',
};

// Preset background colors for customization
export const backgroundPresets = [
  { name: 'Default', light: '#E1E0DC', dark: '#1A1A1A' },
  { name: 'Blush Pink', light: '#FDE8E8', dark: '#2D1F1F' },
  { name: 'Mint Green', light: '#E8F5E9', dark: '#1F2D1F' },
  { name: 'Lavender', light: '#EDE7F6', dark: '#1F1F2D' },
  { name: 'Sky Blue', light: '#E3F2FD', dark: '#1F2630' },
  { name: 'Warm Sand', light: '#FFF8E1', dark: '#2D2A1F' },
  { name: 'Rose Gold', light: '#FCE4EC', dark: '#2D1F24' },
  { name: 'Sage', light: '#E8F5E9', dark: '#1F2D22' },
];

interface ThemeContextType {
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  colors: typeof lightColors;
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;
  backgroundPresets: typeof backgroundPresets;
  selectedPreset: number;
  setSelectedPreset: (index: number) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = '@theme_mode';
const BG_COLOR_STORAGE_KEY = '@bg_color';
const BG_PRESET_STORAGE_KEY = '@bg_preset';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [customBgColor, setCustomBgColor] = useState<string | null>(null);
  const [selectedPreset, setSelectedPresetState] = useState(0);

  // Load saved theme preferences
  useEffect(() => {
    loadThemePreferences();
  }, []);

  const loadThemePreferences = async () => {
    try {
      const [savedTheme, savedBgColor, savedPreset] = await Promise.all([
        AsyncStorage.getItem(THEME_STORAGE_KEY),
        AsyncStorage.getItem(BG_COLOR_STORAGE_KEY),
        AsyncStorage.getItem(BG_PRESET_STORAGE_KEY),
      ]);

      if (savedTheme !== null) {
        setIsDarkMode(savedTheme === 'dark');
      }
      if (savedBgColor !== null) {
        setCustomBgColor(savedBgColor);
      }
      if (savedPreset !== null) {
        setSelectedPresetState(parseInt(savedPreset, 10));
      }
    } catch (error) {
      console.error('Error loading theme preferences:', error);
    }
  };

  const toggleDarkMode = async () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, newMode ? 'dark' : 'light');
    } catch (error) {
      console.error('Error saving theme mode:', error);
    }
  };

  const setBackgroundColor = async (color: string) => {
    setCustomBgColor(color);
    try {
      await AsyncStorage.setItem(BG_COLOR_STORAGE_KEY, color);
    } catch (error) {
      console.error('Error saving background color:', error);
    }
  };

  const setSelectedPreset = async (index: number) => {
    setSelectedPresetState(index);
    const preset = backgroundPresets[index];
    const bgColor = isDarkMode ? preset.dark : preset.light;
    setCustomBgColor(bgColor);
    try {
      await AsyncStorage.setItem(BG_PRESET_STORAGE_KEY, index.toString());
      await AsyncStorage.setItem(BG_COLOR_STORAGE_KEY, bgColor);
    } catch (error) {
      console.error('Error saving preset:', error);
    }
  };

  // Get current colors based on mode
  const baseThemeColors = isDarkMode ? darkColors : lightColors;

  // Apply custom background if set
  const colors = {
    ...baseThemeColors,
    primary: customBgColor || baseThemeColors.primary,
    background: customBgColor || baseThemeColors.background,
  };

  // Get current background color
  const backgroundColor = customBgColor || (isDarkMode ? darkColors.primary : lightColors.primary);

  return (
    <ThemeContext.Provider
      value={{
        isDarkMode,
        toggleDarkMode,
        colors,
        backgroundColor,
        setBackgroundColor,
        backgroundPresets,
        selectedPreset,
        setSelectedPreset,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
