// utils/skinAnalysis/roboflowService.ts

import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import { SKIN_ANALYSIS_CONFIG, getSeverityFromCount } from './config';
import { BoundingBox, RoboflowResponse, SkinAnalysisResult } from './types';

const { roboflow, image: imageConfig } = SKIN_ANALYSIS_CONFIG;

/**
 * Preprocess image for API
 * - Resize to optimal size
 * - Convert to base64
 */
async function preprocessImage(imageUri: string): Promise<{
  base64: string;
  width: number;
  height: number;
}> {
  try {
    // Resize image
    const manipulated = await ImageManipulator.manipulateAsync(
      imageUri,
      [{ resize: { width: imageConfig.maxWidth } }],
      {
        compress: imageConfig.quality,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      }
    );

    return {
      base64: manipulated.base64 || '',
      width: manipulated.width,
      height: manipulated.height,
    };
  } catch (error) {
    console.error('Image preprocessing failed:', error);
    // Fallback: read original as base64
    const base64 = await FileSystem.readAsStringAsync(imageUri, {
      encoding: 'base64',
    });
    return { base64, width: 640, height: 640 };
  }
}

/**
 * Call Roboflow API to detect skin issues
 */
export async function detectSkinIssues(imageUri: string): Promise<SkinAnalysisResult> {
  console.log('🔍 Starting skin analysis...');

  // 1. Preprocess image
  const { base64, width, height } = await preprocessImage(imageUri);
  console.log(`📸 Image preprocessed: ${width}x${height}`);

  // 2. Build API URL
  const url = `${roboflow.baseUrl}/${roboflow.modelId}/${roboflow.modelVersion}?api_key=${roboflow.apiKey}`;

  // 3. Call API
  console.log('🌐 Calling Roboflow API...');
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: base64,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API error: ${response.status} - ${errorText}`);
  }

  const data: RoboflowResponse = await response.json();
  console.log(`✅ Found ${data.predictions.length} detections`);

  // 4. Filter by confidence threshold
  const filteredDetections: BoundingBox[] = data.predictions.filter(
    (d) => d.confidence >= roboflow.confidenceThreshold
  );

  // 5. Count by class
  const countByClass = filteredDetections.reduce((acc, d) => {
    const cls = d.class.toLowerCase();
    acc[cls] = (acc[cls] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // 6. Calculate severity from count
  const severity = getSeverityFromCount(filteredDetections.length);

  // 7. Return result
  return {
    detections: filteredDetections,
    totalCount: filteredDetections.length,
    countByClass,
    severity,
    imageWidth: width,
    imageHeight: height,
    analyzedAt: new Date(),
  };
}

/**
 * Get display color for a detection class
 */
export function getClassColor(className: string): string {
  const colors: Record<string, string> = {
    blackheads: '#4A4A4A',
    whiteheads: '#E8E8E8',
    papules: '#FF6B6B',
    pustules: '#FFD93D',
    nodules: '#C92A2A',
    'dark spot': '#8B4513',
  };
  return colors[className.toLowerCase()] || '#FF6B6B';
}

/**
 * Format results for display
 */
export function formatResultsSummary(result: SkinAnalysisResult): string {
  if (result.totalCount === 0) {
    return 'No skin concerns detected! Your skin looks clear. 🎉';
  }

  const parts = [`Found ${result.totalCount} skin concern(s):`];
  
  Object.entries(result.countByClass).forEach(([type, count]) => {
    parts.push(`• ${type}: ${count}`);
  });

  parts.push(`\nSeverity: ${result.severity.label}`);

  return parts.join('\n');
}
