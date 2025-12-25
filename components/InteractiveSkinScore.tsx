// components/InteractiveSkinScore.tsx
// Interactive Skin Health Score with Singing Bowl Sound (432hz)

import { Audio } from 'expo-av';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

// Audio file - hit starts at 2 seconds, sustain starts around 12 seconds
const SINGING_BOWL_AUDIO = require('../assets/videoplayback.mp3');
const HIT_START_MS = 2000; // Hit sound starts at 2 seconds
const HIT_DURATION_MS = 10000; // Play hit for 10 seconds
const SUSTAIN_START_MS = 12000; // Sustained singing starts at 12 seconds
const LONG_PRESS_DELAY = 400; // Time before long press activates

interface InteractiveSkinScoreProps {
  baseScore: number;
  onScoreInfo?: () => void;
}

interface WellnessFactors {
  waterIntake?: number;
  waterGoal?: number;
  sleepHours?: number;
  sleepGoal?: number;
  veggiesFruits?: number;
  veggiesGoal?: number;
  skinAnalysisScore?: number;
  regimenCompletion?: number;
}

/**
 * Calculate skin health score from wellness factors
 */
export function calculateSkinHealthScore(factors: WellnessFactors): number {
  let score = 50;

  if (factors.waterIntake && factors.waterGoal) {
    const waterRatio = Math.min(factors.waterIntake / factors.waterGoal, 1);
    score += waterRatio * 15;
  }

  if (factors.sleepHours && factors.sleepGoal) {
    const sleepRatio = Math.min(factors.sleepHours / factors.sleepGoal, 1);
    score += sleepRatio * 20;
  }

  if (factors.veggiesFruits && factors.veggiesGoal) {
    const veggieRatio = Math.min(factors.veggiesFruits / factors.veggiesGoal, 1);
    score += veggieRatio * 15;
  }

  if (factors.skinAnalysisScore !== undefined) {
    score += (factors.skinAnalysisScore / 100) * 25;
  } else {
    score += 12.5;
  }

  if (factors.regimenCompletion !== undefined) {
    score += (factors.regimenCompletion / 100) * 25;
  } else {
    score += 12.5;
  }

  return Math.round(Math.max(0, Math.min(100, score)));
}

export default function InteractiveSkinScore({ baseScore, onScoreInfo }: InteractiveSkinScoreProps) {
  const { colors: themeColors } = useTheme();
  const size = 200;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const centerX = size / 2;
  const centerY = size / 2;

  // Animation values
  const animatedScore = useRef(new Animated.Value(0)).current;
  const [displayScore, setDisplayScore] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [holdingScore, setHoldingScore] = useState(baseScore);

  // Audio refs
  const hitSound = useRef<Audio.Sound | null>(null);
  const sustainSound = useRef<Audio.Sound | null>(null);

  // Holding tracking
  const holdStartTime = useRef<number | null>(null);
  const holdInterval = useRef<NodeJS.Timeout | null>(null);
  const fadeInterval = useRef<NodeJS.Timeout | null>(null);

  // Load audio on mount
  useEffect(() => {
    loadAudio();
    return () => {
      unloadAudio();
      if (holdInterval.current) clearInterval(holdInterval.current);
      if (fadeInterval.current) clearInterval(fadeInterval.current);
    };
  }, []);

  // Animate to base score on mount/change
  useEffect(() => {
    if (!isHolding) {
      Animated.timing(animatedScore, {
        toValue: baseScore,
        duration: 2000,
        useNativeDriver: false,
      }).start();
    }
  }, [baseScore, isHolding]);

  // Listen to animated value changes
  useEffect(() => {
    const listener = animatedScore.addListener(({ value }) => {
      setDisplayScore(Math.round(value));
    });
    return () => animatedScore.removeListener(listener);
  }, []);

  const loadAudio = async () => {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      const { sound: hit } = await Audio.Sound.createAsync(
        SINGING_BOWL_AUDIO,
        { shouldPlay: false }
      );
      hitSound.current = hit;

      const { sound: sustain } = await Audio.Sound.createAsync(
        SINGING_BOWL_AUDIO,
        { shouldPlay: false }
      );
      sustainSound.current = sustain;
    } catch (error) {
      console.error('Error loading audio:', error);
    }
  };

  const unloadAudio = async () => {
    try {
      if (hitSound.current) await hitSound.current.unloadAsync();
      if (sustainSound.current) await sustainSound.current.unloadAsync();
    } catch (error) {
      console.error('Error unloading audio:', error);
    }
  };

  // Play hit sound on tap
  const playHitSound = async () => {
    if (!hitSound.current) return;

    try {
      const status = await hitSound.current.getStatusAsync();
      if (status.isLoaded && status.isPlaying) {
        await hitSound.current.stopAsync();
      }

      await hitSound.current.setPositionAsync(HIT_START_MS);
      await hitSound.current.setVolumeAsync(1.0);
      await hitSound.current.playAsync();

      setTimeout(async () => {
        try {
          await hitSound.current?.stopAsync();
        } catch (e) {}
      }, HIT_DURATION_MS);
    } catch (error) {
      console.error('Error playing hit sound:', error);
    }
  };

  // Start sustain sound for long press
  const startSustainSound = async () => {
    if (!sustainSound.current) return;

    try {
      const status = await sustainSound.current.getStatusAsync();
      if (status.isLoaded && status.isPlaying) {
        await sustainSound.current.stopAsync();
      }

      await sustainSound.current.setVolumeAsync(0.3);
      await sustainSound.current.setIsLoopingAsync(true);
      await sustainSound.current.setPositionAsync(SUSTAIN_START_MS);
      await sustainSound.current.playAsync();
    } catch (error) {
      console.error('Error starting sustain sound:', error);
    }
  };

  // Stop sustain sound with 2-second fade out
  const stopSustainSound = async () => {
    if (!sustainSound.current) return;

    try {
      const status = await sustainSound.current.getStatusAsync();
      if (status.isLoaded && status.isPlaying) {
        const currentVolume = status.volume || 1.0;
        const fadeSteps = 20;
        const fadeIntervalMs = 2000 / fadeSteps;
        const volumeStep = currentVolume / fadeSteps;
        let step = 0;

        // Clear any existing fade
        if (fadeInterval.current) clearInterval(fadeInterval.current);

        fadeInterval.current = setInterval(async () => {
          step++;
          const newVolume = Math.max(0, currentVolume - (volumeStep * step));

          try {
            await sustainSound.current?.setVolumeAsync(newVolume);
          } catch (e) {
            if (fadeInterval.current) clearInterval(fadeInterval.current);
            return;
          }

          if (step >= fadeSteps) {
            if (fadeInterval.current) clearInterval(fadeInterval.current);
            try {
              await sustainSound.current?.stopAsync();
            } catch (e) {}
          }
        }, fadeIntervalMs);
      }
    } catch (error) {
      console.error('Error stopping sustain sound:', error);
    }
  };

  // Handle press start
  const handlePressIn = () => {
    // Play hit sound immediately on any press
    playHitSound();
  };

  // Handle long press
  const handleLongPress = () => {
    setIsHolding(true);
    setHoldingScore(baseScore);
    setDisplayScore(baseScore);
    holdStartTime.current = Date.now();

    // Start sustain sound
    startSustainSound();

    // Start incrementing score while holding
    holdInterval.current = setInterval(() => {
      if (holdStartTime.current) {
        const elapsed = Date.now() - holdStartTime.current;
        // Add 10 points per second, max 200
        const bonus = Math.floor(elapsed / 1000) * 10;
        const newScore = Math.min(200, baseScore + bonus);
        setHoldingScore(newScore);
        setDisplayScore(newScore);

        // Increase volume as score goes up
        const intensity = Math.min(1, bonus / 100);
        const volume = 0.3 + intensity * 0.7;
        sustainSound.current?.setVolumeAsync(Math.min(1.0, volume)).catch(() => {});
      }
    }, 100);
  };

  // Handle press end
  const handlePressOut = () => {
    if (isHolding) {
      setIsHolding(false);
      holdStartTime.current = null;

      if (holdInterval.current) {
        clearInterval(holdInterval.current);
        holdInterval.current = null;
      }

      // Stop sound with fade
      stopSustainSound();

      // Animate back to base score
      setHoldingScore(baseScore);
      Animated.timing(animatedScore, {
        toValue: baseScore,
        duration: 1000,
        useNativeDriver: false,
      }).start();
    }
  };

  // Color based on score
  const getScoreColor = (score: number) => {
    if (score >= 150) return '#FF69B4'; // Ultra - Pink/magenta
    if (score >= 90) return '#FFD700'; // Gold - 432hz zone
    if (score >= 80) return colors.accent1; // Excellent - Blue
    if (score >= 60) return '#00C853'; // Good - Green
    return colors.accent2; // Needs Work - Orange
  };

  const currentScore = isHolding ? holdingScore : displayScore;
  const progress = Math.min(currentScore / 100, 2); // Allow up to 200%
  const strokeDashoffset = circumference * (1 - Math.min(progress, 1));

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: themeColors.secondary }]}>Skin Health Score</Text>

      <Pressable
        onPressIn={handlePressIn}
        onLongPress={handleLongPress}
        onPressOut={handlePressOut}
        delayLongPress={LONG_PRESS_DELAY}
        style={[styles.circleContainer, { width: size, height: size }]}
      >
        <Svg width={size} height={size}>
          {/* Background Circle */}
          <Circle
            cx={centerX}
            cy={centerY}
            r={radius}
            stroke={themeColors.lightGray}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress Circle */}
          <Circle
            cx={centerX}
            cy={centerY}
            r={radius}
            stroke={getScoreColor(currentScore)}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform={`rotate(-90 ${centerX} ${centerY})`}
          />
          {/* Glow effect when holding */}
          {isHolding && (
            <Circle
              cx={centerX}
              cy={centerY}
              r={radius}
              stroke={getScoreColor(currentScore)}
              strokeWidth={strokeWidth + 8}
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              transform={`rotate(-90 ${centerX} ${centerY})`}
              opacity={0.3}
            />
          )}
        </Svg>

        {/* Score Display */}
        <View style={styles.scoreContainer}>
          <Text style={[
            styles.scoreNumber,
            { color: themeColors.secondary },
            currentScore >= 90 && styles.scoreNumberGold,
            currentScore >= 150 && styles.scoreNumberUltra,
            isHolding && styles.scoreNumberHolding,
          ]}>
            {currentScore}
          </Text>
          <Text style={[styles.scoreOutOf, { color: themeColors.gray }]}>/{isHolding ? '200' : '100'}</Text>
          {currentScore >= 90 && (
            <Text style={[styles.hzLabel, currentScore >= 150 && styles.hzLabelUltra]}>432hz</Text>
          )}
        </View>
      </Pressable>

      <Text style={[styles.hint, { color: themeColors.gray }]}>
        {isHolding ? 'Keep holding...' : 'Tap to ring • Hold to energize'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
    marginBottom: 16,
  },
  circleContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreNumber: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.secondary,
  },
  scoreNumberGold: {
    color: '#FFD700',
  },
  scoreNumberUltra: {
    color: '#FF69B4',
  },
  scoreNumberHolding: {
    transform: [{ scale: 1.1 }],
  },
  scoreOutOf: {
    fontSize: 20,
    color: colors.gray,
    fontWeight: '600',
  },
  hzLabel: {
    fontSize: 14,
    color: '#FFD700',
    fontWeight: '600',
    marginTop: 4,
  },
  hzLabelUltra: {
    color: '#FF69B4',
  },
  hint: {
    fontSize: 14,
    color: colors.gray,
    marginTop: 16,
    fontStyle: 'italic',
  },
});
