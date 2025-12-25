// components/SkinAnalysis/ResultsCard.tsx

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';
import { SKIN_CLASSES } from '../../app/utils/skinAnalysis/config';
import { SkinAnalysisResult } from '../../app/utils/skinAnalysis/types';
import { colors } from '../../constants/theme';

interface Props {
  skinResults: SkinAnalysisResult;
}

export default function ResultsCard({ skinResults }: Props) {
  const confettiRef = useRef<any>(null);

  // Create animated values for each letter in "clear"
  const letterAnims = useRef(
    'clear'.split('').map(() => new Animated.Value(0))
  ).current;

  // Trigger confetti and wave animation when skin is clear
  useEffect(() => {
    if (skinResults?.totalCount === 0) {
      setTimeout(() => {
        confettiRef.current?.start();
      }, 300);

      // Start wave animation for each letter with staggered delay
      const animations = letterAnims.map((anim, index) => {
        return Animated.loop(
          Animated.sequence([
            Animated.delay(index * 100), // Stagger each letter
            Animated.timing(anim, {
              toValue: 1,
              duration: 300,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: 0,
              duration: 300,
              easing: Easing.inOut(Easing.sin),
              useNativeDriver: true,
            }),
          ])
        );
      });

      Animated.parallel(animations).start();
    }
  }, [skinResults?.totalCount, letterAnims]);

  // Get translateY for each letter
  const getLetterTranslateY = (index: number) => {
    return letterAnims[index].interpolate({
      inputRange: [0, 1],
      outputRange: [0, -8],
    });
  };

  if (!skinResults) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Severity Badge - only show when there are issues */}
      {skinResults.totalCount > 0 ? (
        <View style={[styles.severityBadge, { backgroundColor: skinResults.severity?.color || '#4CAF50' }]}>
          <Text style={styles.severityText}>{skinResults.severity?.label || 'Unknown'}</Text>
        </View>
      ) : null}

      {/* Breakdown by Type */}
      {skinResults.totalCount > 0 && skinResults.countByClass ? (
        <View style={styles.breakdown}>
          <Text style={styles.sectionTitle}>Breakdown</Text>
          {Object.entries(skinResults.countByClass).map(([type, count]) => {
            const info = SKIN_CLASSES[type as keyof typeof SKIN_CLASSES];
            return (
              <View key={type} style={styles.row}>
                <View style={[styles.dot, { backgroundColor: info?.color || '#FF6B6B' }]} />
                <Text style={styles.type}>{info?.label || type}</Text>
                <Text style={styles.count}>{String(count)}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {/* Clear Skin Message */}
      {skinResults.totalCount === 0 ? (
        <View style={styles.clear}>
          <Text style={styles.clearText}>Your skin is looking</Text>
          <View style={styles.clearRow}>
            <Text style={styles.sparkle}>✨</Text>
            <View style={styles.wavyTextContainer}>
              {'clear'.split('').map((letter, index) => (
                <Animated.Text
                  key={index}
                  style={[
                    styles.clearTextGreen,
                    { transform: [{ translateY: getLetterTranslateY(index) }] }
                  ]}
                >
                  {letter}
                </Animated.Text>
              ))}
            </View>
            <Text style={styles.sparkle}>✨</Text>
          </View>
          <ConfettiCannon
            ref={confettiRef}
            count={150}
            origin={{ x: 150, y: -20 }}
            autoStart={false}
            fadeOut={true}
            fallSpeed={2500}
            colors={[colors.accent1, colors.accent2, colors.accent3, colors.green, colors.purple]}
          />
        </View>
      ) : null}

      {/* Extended Analysis from Sister Skincare API */}
      {(skinResults.skinTypeAnalysis || skinResults.wrinkleAnalysis || skinResults.acneAnalysis) ? (
        <View style={styles.extendedAnalysis}>
          {/* Skin Type Analysis */}
          {skinResults.skinTypeAnalysis ? (
            <View style={styles.analysisCard}>
              <View style={styles.analysisHeader}>
                <Text style={styles.analysisIcon}>💧</Text>
                <Text style={styles.analysisTitle}>Skin Type</Text>
              </View>
              <Text style={styles.analysisValue}>
                {skinResults.skinTypeAnalysis.type.charAt(0).toUpperCase() + skinResults.skinTypeAnalysis.type.slice(1)}
              </Text>
              <Text style={styles.analysisConfidence}>
                {(skinResults.skinTypeAnalysis.confidence * 100).toFixed(0)}% confidence
              </Text>
              {skinResults.skinType?.description ? (
                <Text style={styles.analysisDesc}>{skinResults.skinType.description}</Text>
              ) : null}
            </View>
          ) : null}

          {/* Wrinkle Analysis */}
          {skinResults.wrinkleAnalysis ? (
            <View style={styles.analysisCard}>
              <View style={styles.analysisHeader}>
                <Text style={styles.analysisIcon}>✨</Text>
                <Text style={styles.analysisTitle}>Wrinkles</Text>
              </View>
              <Text style={[
                styles.analysisValue,
                { color: skinResults.wrinkleAnalysis.hasWrinkles ? colors.accent2 : colors.green }
              ]}>
                {skinResults.wrinkleAnalysis.hasWrinkles ? 'Detected' : 'None Detected'}
              </Text>
              <Text style={styles.analysisConfidence}>
                {(skinResults.wrinkleAnalysis.confidence * 100).toFixed(0)}% confidence
              </Text>
            </View>
          ) : null}

          {/* Acne Analysis */}
          {skinResults.acneAnalysis ? (
            <View style={styles.analysisCard}>
              <View style={styles.analysisHeader}>
                <Text style={styles.analysisIcon}>🔬</Text>
                <Text style={styles.analysisTitle}>Acne Level</Text>
              </View>
              <Text style={[styles.analysisValue, { color: skinResults.severity?.color || colors.green }]}>
                {skinResults.severity?.label || `Level ${skinResults.acneAnalysis.level}`}
              </Text>
              <Text style={styles.analysisConfidence}>
                {(skinResults.acneAnalysis.confidence * 100).toFixed(0)}% confidence
              </Text>
              {skinResults.severity?.description ? (
                <Text style={styles.analysisDesc}>{skinResults.severity.description}</Text>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : (
        // Fallback to old skin type display
        skinResults.skinType ? (
          <View style={styles.skinTypeSection}>
            <Text style={styles.sectionTitle}>Skin Type</Text>
            <Text style={styles.skinTypeLabel}>{skinResults.skinType.label}</Text>
            {skinResults.skinType.description ? (
              <Text style={styles.skinTypeDesc}>{skinResults.skinType.description}</Text>
            ) : null}
          </View>
        ) : null
      )}

      {/* Timestamp */}
      {skinResults.analyzedAt ? (
        <Text style={styles.timestamp}>
          {`Analyzed ${skinResults.analyzedAt.toLocaleTimeString()}`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 16,
    margin: 16,
    shadowColor: colors.secondary,
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  severityBadge: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  severityText: {
    color: colors.white,
    fontSize: 24,
    fontWeight: 'bold',
  },
  countText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    marginTop: 4,
  },
  breakdown: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.lightGray,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  type: {
    flex: 1,
    fontSize: 16,
    color: colors.secondary,
  },
  count: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
  },
  clear: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  clearText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.secondary,
  },
  clearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  wavyTextContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  sparkle: {
    fontSize: 24,
    marginHorizontal: 8,
  },
  clearTextGreen: {
    fontSize: 32,
    fontWeight: '700',
    fontStyle: 'italic',
    color: colors.green,
  },
  skinTypeSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.lightGray,
  },
  skinTypeLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.secondary,
  },
  skinTypeDesc: {
    fontSize: 14,
    color: colors.gray,
    marginTop: 4,
  },
  // Extended Analysis Styles
  extendedAnalysis: {
    marginTop: 16,
    gap: 12,
  },
  analysisCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.lightGray,
  },
  analysisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  analysisIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  analysisTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  analysisValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.secondary,
    marginBottom: 4,
  },
  analysisConfidence: {
    fontSize: 12,
    color: colors.gray,
    fontStyle: 'italic',
  },
  analysisDesc: {
    fontSize: 13,
    color: colors.gray,
    marginTop: 8,
    lineHeight: 18,
  },
  timestamp: {
    fontSize: 11,
    color: colors.gray,
    textAlign: 'center',
    marginTop: 16,
  },
});