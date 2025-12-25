// utils/skinAnalysis/skinApiService.ts
// Integration with Sister Skincare API for skin analysis

import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { SKIN_ANALYSIS_CONFIG } from './config';
import { SkinAnalysisResult } from './types';

const API_BASE_URL = 'https://skin-api-256339963990.northamerica-northeast1.run.app';

/**
 * API Response types for the skin analysis API
 */
export interface SkinApiClassification {
  label: string;
  score: number;
}

export interface SkinApiTopResult {
  top: SkinApiClassification;
  raw: SkinApiClassification[];
}

export interface SkinApiResponse {
  [filename: string]: {
    skin_type: SkinApiTopResult;
    wrinkles: SkinApiTopResult;
    acne: SkinApiTopResult;
    meta: {
      models: {
        skin_type: string;
        wrinkles: string;
        acne: string;
      };
    };
  };
}

/**
 * Extended analysis result with skin type and wrinkle data
 */
export interface ExtendedSkinAnalysisResult extends SkinAnalysisResult {
  skinTypeAnalysis?: {
    type: 'dry' | 'oily' | 'normal' | 'combination';
    confidence: number;
    rawScores: SkinApiClassification[];
  };
  wrinkleAnalysis?: {
    hasWrinkles: boolean;
    confidence: number;
    rawScores: SkinApiClassification[];
  };
  acneAnalysis?: {
    level: number;
    label: string;
    confidence: number;
    rawScores: SkinApiClassification[];
  };
}

/**
 * Preprocess image for API - resize and prepare for upload
 */
async function preprocessImageForApi(imageUri: string): Promise<{
  uri: string;
  width: number;
  height: number;
}> {
  try {
    const { image: imageConfig } = SKIN_ANALYSIS_CONFIG;

    // Resize image to optimal size
    const manipulated = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: imageConfig.maxWidth } }],
      {
        compress: imageConfig.quality,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    return {
      uri: manipulated.uri,
      width: manipulated.width,
      height: manipulated.height,
    };
  } catch (error) {
    console.error('Image preprocessing failed:', error);
    // Return original if preprocessing fails
    return { uri: imageUri, width: 640, height: 640 };
  }
}

/**
 * Convert acne level string to numeric level
 */
function parseAcneLevel(label: string): number {
  const match = label.match(/level\s*(-?\d+)/i);
  if (match) {
    return parseInt(match[1], 10);
  }
  return 0;
}

/**
 * Get severity info from acne level
 */
function getSeverityFromAcneLevel(level: number): {
  level: number;
  label: string;
  color: string;
  description: string;
} {
  if (level <= 0) {
    return {
      level: 0,
      label: 'Clear',
      color: '#4CAF50',
      description: 'Your skin looks clear and healthy!',
    };
  }
  if (level === 1) {
    return {
      level: 1,
      label: 'Mild',
      color: '#8BC34A',
      description: 'Minor skin concerns detected.',
    };
  }
  if (level === 2) {
    return {
      level: 2,
      label: 'Moderate',
      color: '#FFC107',
      description: 'Some skin concerns that may benefit from treatment.',
    };
  }
  if (level === 3) {
    return {
      level: 3,
      label: 'Significant',
      color: '#FF9800',
      description: 'Consider consulting a dermatologist.',
    };
  }
  return {
    level: 4,
    label: 'Severe',
    color: '#F44336',
    description: 'Professional consultation recommended.',
  };
}

/**
 * Call the Sister Skincare API to analyze skin
 */
export async function analyzeSkinWithApi(imageUri: string): Promise<ExtendedSkinAnalysisResult> {
  console.log('🔬 Starting skin analysis with Sister Skincare API...');

  // 1. Preprocess image
  const { uri: processedUri, width, height } = await preprocessImageForApi(imageUri);
  console.log(`📸 Image preprocessed: ${width}x${height}`);

  // 2. Read file as blob for upload
  const fileInfo = await FileSystem.getInfoAsync(processedUri);
  if (!fileInfo.exists) {
    throw new Error('Image file not found');
  }

  // 3. Create form data
  const formData = new FormData();

  // Create file object for upload
  const filename = 'skin-analysis.jpg';
  formData.append('files', {
    uri: processedUri,
    type: 'image/jpeg',
    name: filename,
  } as any);

  // 4. Call API
  console.log('🌐 Calling Sister Skincare API...');
  const response = await fetch(`${API_BASE_URL}/analyze`, {
    method: 'POST',
    body: formData,
    headers: {
      'Accept': 'application/json',
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('API Error:', response.status, errorText);
    throw new Error(`API error: ${response.status} - ${errorText}`);
  }

  const data: SkinApiResponse = await response.json();
  console.log('✅ API Response received:', JSON.stringify(data, null, 2));

  // 5. Parse response - find the result (key is the filename)
  const resultKey = Object.keys(data)[0];
  if (!resultKey) {
    throw new Error('No results in API response');
  }

  const result = data[resultKey];

  // 6. Extract skin type
  const skinType = result.skin_type.top.label.toLowerCase() as 'dry' | 'oily' | 'normal' | 'combination';
  const skinTypeConfidence = result.skin_type.top.score;

  // 7. Extract wrinkle analysis
  const hasWrinkles = result.wrinkles.top.label.toLowerCase().includes('wrinkle') &&
                      !result.wrinkles.top.label.toLowerCase().includes('non-wrinkle');
  const wrinkleConfidence = result.wrinkles.top.score;

  // 8. Extract acne analysis
  const acneLevel = parseAcneLevel(result.acne.top.label);
  const acneConfidence = result.acne.top.score;
  const severity = getSeverityFromAcneLevel(acneLevel);

  // 9. Build result
  const analysisResult: ExtendedSkinAnalysisResult = {
    // Basic detection info (empty since this API doesn't do bounding boxes)
    detections: [],
    totalCount: acneLevel > 0 ? acneLevel : 0,
    countByClass: acneLevel > 0 ? { acne: acneLevel } : {},

    // Severity from acne level
    severity,

    // Skin type
    skinType: {
      type: skinType,
      label: skinType.charAt(0).toUpperCase() + skinType.slice(1),
      confidence: skinTypeConfidence,
      description: getSkinTypeDescription(skinType),
    },

    // Image metadata
    imageWidth: width,
    imageHeight: height,

    // Timestamp
    analyzedAt: new Date(),

    // Extended analysis data
    skinTypeAnalysis: {
      type: skinType,
      confidence: skinTypeConfidence,
      rawScores: result.skin_type.raw,
    },
    wrinkleAnalysis: {
      hasWrinkles,
      confidence: wrinkleConfidence,
      rawScores: result.wrinkles.raw,
    },
    acneAnalysis: {
      level: acneLevel,
      label: result.acne.top.label,
      confidence: acneConfidence,
      rawScores: result.acne.raw,
    },
  };

  console.log('✅ Skin analysis complete!');
  console.log(`   Skin Type: ${skinType} (${(skinTypeConfidence * 100).toFixed(1)}%)`);
  console.log(`   Wrinkles: ${hasWrinkles ? 'Yes' : 'No'} (${(wrinkleConfidence * 100).toFixed(1)}%)`);
  console.log(`   Acne Level: ${acneLevel} - ${severity.label}`);

  return analysisResult;
}

/**
 * Get description for skin type
 */
function getSkinTypeDescription(type: string): string {
  const descriptions: Record<string, string> = {
    dry: 'Your skin tends to feel tight and may have flaky patches. Focus on hydrating products.',
    oily: 'Your skin produces excess sebum. Look for oil-free and mattifying products.',
    normal: 'Your skin is well-balanced. Maintain with a consistent routine.',
    combination: 'You have both oily and dry areas. Use targeted products for different zones.',
  };
  return descriptions[type] || 'Maintain a balanced skincare routine.';
}

/**
 * Check API health
 */
export async function checkApiHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    return response.ok;
  } catch {
    return false;
  }
}
