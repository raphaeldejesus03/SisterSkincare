// File: components/SkinInsights.tsx
// AI-powered skin insights combining rule-based and OpenAI predictions
// Uses skin profile + wellness data + weather for personalized recommendations

import { Ionicons } from '@expo/vector-icons';
import { useAction } from 'convex/react';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { api } from '../convex/_generated/api';
import { colors } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

interface WellnessData {
  waterIntake: number;
  waterGoal: number;
  sleepHours: number;
  sleepGoal: number;
  veggiesFruits: number;
  veggiesGoal: number;
}

interface WeatherData {
  temp: number;
  condition: string;
  uvIndex: number;
  humidity?: number;
}

interface WeeklyData {
  day: string;
  water: number;
  sleep: number;
  veggies: number;
}

interface SkinProfileData {
  baumannType?: string;
  fitzpatrickType?: number;
  skinConcerns: string[];
  primaryGoals: string[];
  productSensitivity?: string;
  diagnosedConditions: string[];
  age?: number;
  location?: string;
}

interface SkinInsightsProps {
  wellness: WellnessData;
  weather: WeatherData;
  weeklyData?: WeeklyData[];
  skinProfile?: SkinProfileData | null;
  useAI?: boolean; // Whether to use OpenAI for insights
}

interface Insight {
  type: 'tip' | 'warning' | 'success' | 'info';
  icon: string;
  title: string;
  message: string;
  priority: number;
}

// Rule-based prediction engine (fallback when AI not available)
const generateInsights = (
  wellness: WellnessData,
  weather: WeatherData,
  weeklyData?: WeeklyData[],
  skinProfile?: SkinProfileData | null
): Insight[] => {
  const insights: Insight[] = [];

  const waterPercent = (wellness.waterIntake / wellness.waterGoal) * 100;
  const sleepPercent = (wellness.sleepHours / wellness.sleepGoal) * 100;
  const veggiesPercent = (wellness.veggiesFruits / wellness.veggiesGoal) * 100;

  // ===== SKIN PROFILE-BASED RULES =====

  if (skinProfile) {
    // Baumann type specific advice
    if (skinProfile.baumannType) {
      const isOily = skinProfile.baumannType.startsWith('O');
      const isDry = skinProfile.baumannType.startsWith('D');
      const isSensitive = skinProfile.baumannType.includes('S');
      const isPigmented = skinProfile.baumannType.includes('P');

      if (isOily && weather.humidity && weather.humidity >= 70) {
        insights.push({
          type: 'tip',
          icon: 'water-outline',
          title: 'Oily Skin + Humidity',
          message: 'Your oily skin may produce more sebum today. Use oil-free products and consider blotting papers.',
          priority: 2,
        });
      }

      if (isDry && weather.temp <= 15) {
        insights.push({
          type: 'tip',
          icon: 'snow',
          title: 'Dry Skin + Cold Weather',
          message: 'Cold weather can worsen dry skin. Layer hydrating serums under a rich moisturizer.',
          priority: 2,
        });
      }

      if (isSensitive) {
        insights.push({
          type: 'info',
          icon: 'shield-checkmark',
          title: 'Sensitive Skin Care',
          message: 'Stick to gentle, fragrance-free products. Patch test any new products first.',
          priority: 4,
        });
      }

      if (isPigmented && weather.uvIndex >= 5) {
        insights.push({
          type: 'warning',
          icon: 'sunny',
          title: 'Pigmentation + UV Alert',
          message: `UV index is ${weather.uvIndex}. Your skin is prone to dark spots - use SPF 50+ and reapply every 2 hours!`,
          priority: 1,
        });
      }
    }

    // Fitzpatrick type sun advice
    if (skinProfile.fitzpatrickType && skinProfile.fitzpatrickType <= 2 && weather.uvIndex >= 4) {
      insights.push({
        type: 'warning',
        icon: 'sunny',
        title: 'Fair Skin Sun Warning',
        message: 'Your skin type burns easily. Seek shade, wear protective clothing, and use SPF 50+.',
        priority: 1,
      });
    }

    // Skin concern specific tips
    if (skinProfile.skinConcerns.includes('Acne') && sleepPercent < 70) {
      insights.push({
        type: 'tip',
        icon: 'moon',
        title: 'Sleep & Acne',
        message: 'Poor sleep can trigger breakouts. Aim for 7-8 hours to help regulate hormones.',
        priority: 2,
      });
    }

    if (skinProfile.skinConcerns.includes('Dehydration') && waterPercent < 60) {
      insights.push({
        type: 'warning',
        icon: 'water',
        title: 'Hydration Alert',
        message: `You're concerned about dehydration but only at ${Math.round(waterPercent)}% of your water goal. Drink up!`,
        priority: 1,
      });
    }

    if (skinProfile.skinConcerns.includes('Fine Lines') || skinProfile.skinConcerns.includes('Wrinkles')) {
      if (sleepPercent >= 90) {
        insights.push({
          type: 'success',
          icon: 'moon',
          title: 'Anti-Aging Sleep',
          message: 'Great sleep! Collagen production peaks during deep sleep - you\'re helping reduce fine lines.',
          priority: 5,
        });
      }
    }

    // Goal-specific advice
    if (skinProfile.primaryGoals.includes('Brightening') && veggiesPercent < 50) {
      insights.push({
        type: 'tip',
        icon: 'nutrition',
        title: 'Eat for Brightness',
        message: 'For glowing skin, eat more vitamin C-rich foods like citrus, berries, and leafy greens.',
        priority: 3,
      });
    }

    if (skinProfile.primaryGoals.includes('Anti-aging')) {
      insights.push({
        type: 'info',
        icon: 'sparkles',
        title: 'Anti-Aging Tip',
        message: 'Consistency is key! Apply retinol at night and always use SPF during the day.',
        priority: 4,
      });
    }
  }

  // ===== WEATHER + HYDRATION RULES =====

  if (weather.uvIndex >= 6 && waterPercent < 50) {
    insights.push({
      type: 'warning',
      icon: 'alert-circle',
      title: 'Dehydration Risk',
      message: `High UV (${weather.uvIndex}) combined with low water intake can cause skin dehydration. Drink ${wellness.waterGoal - wellness.waterIntake} more glasses today!`,
      priority: 1,
    });
  }

  if (weather.uvIndex >= 8) {
    insights.push({
      type: 'warning',
      icon: 'sunny',
      title: 'Extreme UV Alert',
      message: 'UV index is very high. Use SPF 50+, wear protective clothing, and avoid direct sun between 10am-4pm.',
      priority: 2,
    });
  } else if (weather.uvIndex >= 6) {
    insights.push({
      type: 'tip',
      icon: 'sunny-outline',
      title: 'Sun Protection Needed',
      message: 'Apply SPF 30+ sunscreen and reapply every 2 hours if outdoors.',
      priority: 3,
    });
  }

  if (weather.temp >= 30 && waterPercent < 75) {
    insights.push({
      type: 'tip',
      icon: 'water',
      title: 'Stay Hydrated',
      message: `It's ${weather.temp}°C outside! Increase your water intake to prevent skin from looking dull.`,
      priority: 2,
    });
  }

  if (weather.temp <= 10) {
    insights.push({
      type: 'tip',
      icon: 'snow',
      title: 'Cold Weather Care',
      message: 'Cold temperatures can dry out skin. Use a richer moisturizer and don\'t skip SPF!',
      priority: 4,
    });
  }

  if (weather.humidity && weather.humidity >= 70 && !skinProfile?.baumannType?.startsWith('O')) {
    insights.push({
      type: 'info',
      icon: 'water-outline',
      title: 'High Humidity',
      message: 'High humidity can cause excess oil. Use lightweight, water-based products.',
      priority: 5,
    });
  }

  // ===== SLEEP + SKIN RULES =====

  if (sleepPercent < 75) {
    insights.push({
      type: 'warning',
      icon: 'moon',
      title: 'Sleep & Skin Recovery',
      message: `Only ${wellness.sleepHours}h sleep logged. Skin repairs itself during sleep - aim for ${wellness.sleepGoal}h.`,
      priority: 2,
    });
  }

  if (sleepPercent >= 100) {
    insights.push({
      type: 'success',
      icon: 'moon',
      title: 'Great Sleep!',
      message: 'You hit your sleep goal! Your skin cells are regenerating optimally.',
      priority: 6,
    });
  }

  // ===== NUTRITION + SKIN RULES =====

  if (veggiesPercent < 60) {
    insights.push({
      type: 'tip',
      icon: 'nutrition',
      title: 'Boost Antioxidants',
      message: 'Eat more colorful fruits and veggies! They contain vitamins A, C, E that fight free radicals.',
      priority: 3,
    });
  }

  if (veggiesPercent >= 100) {
    insights.push({
      type: 'success',
      icon: 'leaf',
      title: 'Nutrition Goal Met!',
      message: 'Excellent! Your antioxidant-rich diet is helping protect your skin.',
      priority: 6,
    });
  }

  // ===== COMBINED FACTORS =====

  if (waterPercent >= 100 && sleepPercent >= 100 && veggiesPercent >= 100) {
    insights.push({
      type: 'success',
      icon: 'star',
      title: 'Perfect Day!',
      message: 'You\'ve hit all your wellness goals! Your skin will thank you with a healthy glow.',
      priority: 0,
    });
  }

  if (waterPercent < 50 && sleepPercent < 75 && veggiesPercent < 60) {
    insights.push({
      type: 'warning',
      icon: 'fitness',
      title: 'Wellness Check',
      message: 'Hydration, sleep, and nutrition are all below target. This can lead to dull, tired-looking skin.',
      priority: 1,
    });
  }

  // ===== WEEKLY TREND ANALYSIS =====

  if (weeklyData && weeklyData.length >= 5) {
    const recentWater = weeklyData.slice(-3).reduce((sum, d) => sum + d.water, 0) / 3;
    const earlierWater = weeklyData.slice(0, 3).reduce((sum, d) => sum + d.water, 0) / 3;

    if (recentWater < earlierWater * 0.7) {
      insights.push({
        type: 'info',
        icon: 'trending-down',
        title: 'Hydration Declining',
        message: 'Your water intake has dropped this week. Consistent hydration is key for healthy skin.',
        priority: 3,
      });
    }

    const recentSleep = weeklyData.slice(-3).reduce((sum, d) => sum + d.sleep, 0) / 3;
    const earlierSleep = weeklyData.slice(0, 3).reduce((sum, d) => sum + d.sleep, 0) / 3;

    if (recentSleep > earlierSleep * 1.2) {
      insights.push({
        type: 'success',
        icon: 'trending-up',
        title: 'Sleep Improving!',
        message: 'Your sleep has improved this week. Keep it up!',
        priority: 5,
      });
    }
  }

  return insights.sort((a, b) => a.priority - b.priority);
};

// Generate daily summary
const generateDailySummary = (
  wellness: WellnessData,
  weather: WeatherData,
  skinProfile?: SkinProfileData | null
): string => {
  const waterPercent = (wellness.waterIntake / wellness.waterGoal) * 100;
  const sleepPercent = (wellness.sleepHours / wellness.sleepGoal) * 100;
  const veggiesPercent = (wellness.veggiesFruits / wellness.veggiesGoal) * 100;
  const overallScore = (waterPercent + sleepPercent + veggiesPercent) / 3;

  let summary = '';

  // Add skin type context if available
  const skinTypeIntro = skinProfile?.baumannType
    ? `As a ${skinProfile.baumannType} skin type, `
    : '';

  if (overallScore >= 90) {
    summary = `${skinTypeIntro}Outstanding day for your skin! With ${wellness.waterIntake} glasses of water, ${wellness.sleepHours}h sleep, and ${wellness.veggiesFruits} servings of fruits/veggies, you're giving your skin everything it needs.`;
  } else if (overallScore >= 70) {
    summary = `${skinTypeIntro}Good progress today! You're at ${Math.round(overallScore)}% of your wellness goals. `;
    if (waterPercent < sleepPercent && waterPercent < veggiesPercent) {
      summary += `Focus on drinking ${wellness.waterGoal - wellness.waterIntake} more glasses of water.`;
    } else if (sleepPercent < waterPercent && sleepPercent < veggiesPercent) {
      summary += `Try to get more rest tonight for skin recovery.`;
    } else {
      summary += `Add more fruits and veggies for skin-boosting antioxidants.`;
    }
  } else if (overallScore >= 50) {
    summary = `${skinTypeIntro}Room for improvement! Your skin wellness is at ${Math.round(overallScore)}%. Small changes like an extra glass of water or 30 more minutes of sleep can make a big difference.`;
  } else {
    summary = `${skinTypeIntro}Let's boost your skin health! Start with the basics: drink water regularly, aim for ${wellness.sleepGoal}h sleep, and add colorful foods to your meals.`;
  }

  if (weather.uvIndex >= 6) {
    summary += ` Don't forget SPF today - UV is ${weather.uvIndex >= 8 ? 'very high' : 'high'}!`;
  }

  return summary;
};

// Get skin prediction for tomorrow
const getSkinPrediction = (
  wellness: WellnessData,
  weather: WeatherData,
  skinProfile?: SkinProfileData | null
): { prediction: string; emoji: string } => {
  const waterPercent = (wellness.waterIntake / wellness.waterGoal) * 100;
  const sleepPercent = (wellness.sleepHours / wellness.sleepGoal) * 100;
  const veggiesPercent = (wellness.veggiesFruits / wellness.veggiesGoal) * 100;

  // Add skin profile context
  const hasAcneConcern = skinProfile?.skinConcerns.includes('Acne');
  const hasDryConcern = skinProfile?.skinConcerns.includes('Dehydration');

  if (waterPercent >= 90 && sleepPercent >= 90 && veggiesPercent >= 80) {
    return {
      prediction: 'Glowing! Your skin should look hydrated and refreshed tomorrow.',
      emoji: '✨',
    };
  } else if (waterPercent >= 70 && sleepPercent >= 70) {
    return {
      prediction: 'Looking good! Expect healthy-looking skin with good hydration.',
      emoji: '😊',
    };
  } else if (sleepPercent < 60) {
    const extra = hasAcneConcern ? ' This might also trigger breakouts.' : '';
    return {
      prediction: `You might notice some tiredness around your eyes.${extra} Extra rest would help!`,
      emoji: '😴',
    };
  } else if (waterPercent < 50) {
    const extra = hasDryConcern ? ' This is especially important for your dehydration concerns.' : '';
    return {
      prediction: `Skin may feel a bit dry.${extra} Hydrate well and use a good moisturizer tonight.`,
      emoji: '💧',
    };
  } else {
    return {
      prediction: 'Average skin day expected. Boost your wellness habits for better results!',
      emoji: '📈',
    };
  }
};

export default function SkinInsights({
  wellness,
  weather,
  weeklyData,
  skinProfile,
  useAI = false
}: SkinInsightsProps) {
  const { colors: themeColors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [currentInsightIndex, setCurrentInsightIndex] = useState(0);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Convex action for AI insights
  const generateAIInsights = useAction(api.aiInsights.generateSkinInsights);

  const insights = generateInsights(wellness, weather, weeklyData, skinProfile);
  const summary = aiInsights?.insights?.dailySummary || generateDailySummary(wellness, weather, skinProfile);
  const prediction = aiInsights?.insights?.tomorrowPrediction
    ? { prediction: aiInsights.insights.tomorrowPrediction, emoji: '🤖' }
    : getSkinPrediction(wellness, weather, skinProfile);

  // Fetch AI insights when expanded and useAI is true
  const fetchAIInsights = async () => {
    if (!useAI || !skinProfile || aiInsights) return;

    setIsLoadingAI(true);
    try {
      const result = await generateAIInsights({
        skinProfile: {
          baumannType: skinProfile.baumannType,
          fitzpatrickType: skinProfile.fitzpatrickType,
          skinConcerns: skinProfile.skinConcerns,
          primaryGoals: skinProfile.primaryGoals,
          productSensitivity: skinProfile.productSensitivity || 'sometimes',
          diagnosedConditions: skinProfile.diagnosedConditions,
          age: skinProfile.age || 25,
          location: skinProfile.location || 'Unknown',
        },
        wellness: {
          waterIntake: wellness.waterIntake,
          waterGoal: wellness.waterGoal,
          sleepHours: wellness.sleepHours,
          sleepGoal: wellness.sleepGoal,
          veggiesFruits: wellness.veggiesFruits,
          veggiesGoal: wellness.veggiesGoal,
        },
        weather: {
          temperature: weather.temp,
          humidity: weather.humidity || 50,
          uvIndex: weather.uvIndex,
          condition: weather.condition,
        },
      });

      if (result.success) {
        setAiInsights(result);
      }
    } catch (error) {
      console.error('Error fetching AI insights:', error);
    } finally {
      setIsLoadingAI(false);
    }
  };

  // Auto-rotate insights every 5 seconds
  useEffect(() => {
    if (insights.length <= 1) return;

    const interval = setInterval(() => {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      setTimeout(() => {
        setCurrentInsightIndex((prev) => (prev + 1) % Math.min(insights.length, 3));
      }, 200);
    }, 5000);

    return () => clearInterval(interval);
  }, [insights.length]);

  const getTypeColor = (type: Insight['type']) => {
    switch (type) {
      case 'warning': return colors.accent3;
      case 'success': return colors.accent2;
      case 'tip': return colors.accent1;
      case 'info': return colors.gray;
      default: return colors.secondary;
    }
  };

  const handleExpand = () => {
    const newExpanded = !expanded;
    setExpanded(newExpanded);
    if (newExpanded && useAI && !aiInsights) {
      fetchAIInsights();
    }
  };

  const currentInsight = insights[currentInsightIndex];

  return (
    <View style={[styles.container, { backgroundColor: themeColors.secondary + '10' }]}>
      {/* Header */}
      <TouchableOpacity
        style={styles.header}
        onPress={handleExpand}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <View style={styles.aiIconContainer}>
            <Ionicons name="sparkles" size={20} color={colors.accent2} />
          </View>
          <View>
            <Text style={[styles.headerTitle, { color: themeColors.secondary }]}>AI Skin Insights</Text>
            {skinProfile?.baumannType && (
              <Text style={[styles.skinTypeLabel, { color: themeColors.gray }]}>{skinProfile.baumannType} Skin Type</Text>
            )}
          </View>
        </View>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          color={themeColors.secondary}
        />
      </TouchableOpacity>

      {/* Current Insight Card */}
      {currentInsight && (
        <Animated.View style={[styles.insightCard, { opacity: fadeAnim, backgroundColor: themeColors.primary }]}>
          <View style={[styles.insightIcon, { backgroundColor: getTypeColor(currentInsight.type) + '20' }]}>
            <Ionicons
              name={currentInsight.icon as any}
              size={24}
              color={getTypeColor(currentInsight.type)}
            />
          </View>
          <View style={styles.insightContent}>
            <Text style={[styles.insightTitle, { color: themeColors.secondary }]}>{currentInsight.title}</Text>
            <Text style={[styles.insightMessage, { color: themeColors.gray }]}>{currentInsight.message}</Text>
          </View>
        </Animated.View>
      )}

      {/* Insight dots indicator */}
      {insights.length > 1 && (
        <View style={styles.dotsContainer}>
          {insights.slice(0, 3).map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                { backgroundColor: themeColors.lightGray },
                index === currentInsightIndex && styles.dotActive
              ]}
            />
          ))}
          {insights.length > 3 && (
            <Text style={[styles.moreText, { color: themeColors.gray }]}>+{insights.length - 3} more</Text>
          )}
        </View>
      )}

      {/* Expanded Section */}
      {expanded && (
        <View style={[styles.expandedSection, { borderTopColor: themeColors.lightGray }]}>
          {/* AI Loading */}
          {isLoadingAI && (
            <View style={styles.aiLoadingContainer}>
              <ActivityIndicator size="small" color={colors.accent2} />
              <Text style={[styles.aiLoadingText, { color: themeColors.gray }]}>Generating AI insights...</Text>
            </View>
          )}

          {/* AI Skin Type Tip */}
          {aiInsights?.insights?.skinTypeTip && (
            <View style={styles.aiCard}>
              <View style={styles.aiCardHeader}>
                <Ionicons name="sparkles" size={16} color={colors.accent2} />
                <Text style={[styles.aiCardTitle, { color: themeColors.secondary }]}>AI Tip for {skinProfile?.baumannType}</Text>
              </View>
              <Text style={[styles.aiCardText, { color: themeColors.gray }]}>{aiInsights.insights.skinTypeTip}</Text>
            </View>
          )}

          {/* AI Weather Tip */}
          {aiInsights?.insights?.weatherTip && (
            <View style={styles.aiCard}>
              <View style={styles.aiCardHeader}>
                <Ionicons name="partly-sunny" size={16} color={colors.accent3} />
                <Text style={[styles.aiCardTitle, { color: themeColors.secondary }]}>Weather Recommendation</Text>
              </View>
              <Text style={[styles.aiCardText, { color: themeColors.gray }]}>{aiInsights.insights.weatherTip}</Text>
            </View>
          )}

          {/* Daily Summary */}
          <View style={[styles.summaryCard, { backgroundColor: themeColors.primary }]}>
            <View style={styles.summaryHeader}>
              <Ionicons name="document-text" size={18} color={themeColors.secondary} />
              <Text style={[styles.summaryTitle, { color: themeColors.secondary }]}>Daily Summary</Text>
            </View>
            <Text style={[styles.summaryText, { color: themeColors.gray }]}>{summary}</Text>
          </View>

          {/* Skin Prediction */}
          <View style={styles.predictionCard}>
            <View style={styles.predictionHeader}>
              <Ionicons name="eye" size={18} color={themeColors.secondary} />
              <Text style={[styles.predictionTitle, { color: themeColors.secondary }]}>Tomorrow's Prediction</Text>
            </View>
            <View style={styles.predictionContent}>
              <Text style={styles.predictionEmoji}>{prediction.emoji}</Text>
              <Text style={[styles.predictionText, { color: themeColors.secondary }]}>{prediction.prediction}</Text>
            </View>
          </View>

          {/* All Insights */}
          {insights.length > 1 && (
            <View style={[styles.allInsights, { backgroundColor: themeColors.primary }]}>
              <Text style={[styles.allInsightsTitle, { color: themeColors.secondary }]}>All Insights ({insights.length})</Text>
              {insights.map((insight, index) => (
                <View key={index} style={styles.miniInsight}>
                  <Ionicons
                    name={insight.icon as any}
                    size={16}
                    color={getTypeColor(insight.type)}
                  />
                  <Text style={[styles.miniInsightText, { color: themeColors.gray }]}>{insight.title}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Refresh AI Button */}
          {useAI && skinProfile && (
            <TouchableOpacity
              style={styles.refreshButton}
              onPress={fetchAIInsights}
              disabled={isLoadingAI}
            >
              <Ionicons name="refresh" size={16} color={colors.accent1} />
              <Text style={styles.refreshButtonText}>
                {aiInsights ? 'Refresh AI Insights' : 'Get AI Insights'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.secondary + '10',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  aiIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accent2 + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.secondary,
    fontStyle: 'italic',
  },
  skinTypeLabel: {
    fontSize: 11,
    color: colors.gray,
    marginTop: 2,
  },
  insightCard: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 12,
    gap: 12,
    alignItems: 'flex-start',
  },
  insightIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  insightContent: {
    flex: 1,
  },
  insightTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
    marginBottom: 4,
  },
  insightMessage: {
    fontSize: 13,
    color: colors.gray,
    lineHeight: 18,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.lightGray,
  },
  dotActive: {
    backgroundColor: colors.accent2,
    width: 18,
  },
  moreText: {
    fontSize: 11,
    color: colors.gray,
    marginLeft: 4,
  },
  expandedSection: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.lightGray,
    paddingTop: 16,
  },
  aiLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 8,
  },
  aiLoadingText: {
    fontSize: 13,
    color: colors.gray,
  },
  aiCard: {
    backgroundColor: colors.accent2 + '10',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent2,
  },
  aiCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  aiCardTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondary,
  },
  aiCardText: {
    fontSize: 13,
    color: colors.gray,
    lineHeight: 19,
  },
  summaryCard: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
  },
  summaryText: {
    fontSize: 13,
    color: colors.gray,
    lineHeight: 20,
  },
  predictionCard: {
    backgroundColor: colors.accent2 + '15',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  predictionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  predictionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.secondary,
  },
  predictionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  predictionEmoji: {
    fontSize: 28,
  },
  predictionText: {
    flex: 1,
    fontSize: 13,
    color: colors.secondary,
    lineHeight: 18,
  },
  allInsights: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  allInsightsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.secondary,
    marginBottom: 10,
  },
  miniInsight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  miniInsightText: {
    fontSize: 13,
    color: colors.gray,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  refreshButtonText: {
    fontSize: 13,
    color: colors.accent1,
    fontWeight: '600',
  },
});
