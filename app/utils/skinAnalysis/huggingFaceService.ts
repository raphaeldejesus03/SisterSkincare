// utils/skinAnalysis/huggingFaceService.ts
// NOTE: HuggingFace Inference API has changed - many models not deployed
// This file is for future use when HF models become available

import * as ImageManipulator from 'expo-image-manipulator';
import {
    ACNE_SEVERITY_LEVELS,
    SKIN_ANALYSIS_CONFIG,
    SKIN_TYPES,
} from './config';
import {
    AcneSeverityResult,
    HuggingFaceClassificationResponse,
    SkinTypeResult,
} from './types';

const { huggingFace } = SKIN_ANALYSIS_CONFIG;

/**
 * Get image as base64 resized for HuggingFace (224x224)
 */
async function getImageBase64(imageUri: string): Promise<string> {
  const manipulatedImage = await ImageManipulator.manipulateAsync(
    imageUri,
    [{ resize: { width: 224, height: 224 } }],
    {
      compress: 0.9,
      format: ImageManipulator.SaveFormat.JPEG,
      base64: true,
    }
  );
  return manipulatedImage.base64!;
}

/**
 * Call Hugging Face Inference API
 */
async function callHuggingFaceAPI(
  modelId: string,
  imageUri: string
): Promise<HuggingFaceClassificationResponse[]> {
  if (!huggingFace.apiToken) {
    throw new Error('HuggingFace API token not configured');
  }

  const base64Image = await getImageBase64(imageUri);
  
  // Convert base64 to binary
  const binaryString = atob(base64Image);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const response = await fetch(
    `${huggingFace.baseUrl}/${modelId}`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${huggingFace.apiToken}`,
        'Content-Type': 'application/octet-stream',
      },
      body: bytes,
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    
    // Handle model loading (cold start)
    if (response.status === 503) {
      const errorData = JSON.parse(errorText);
      if (errorData.error?.includes('loading')) {
        console.log('⏳ Model is loading, retrying in 20s...');
        await new Promise(resolve => setTimeout(resolve, 20000));
        return callHuggingFaceAPI(modelId, imageUri);
      }
    }
    
    throw new Error(`Hugging Face API error: ${response.status} - ${errorText}`);
  }

  return response.json();
}

/**
 * Classify acne severity using skintelligent-acne model
 */
export async function classifyAcneSeverity(
  imageUri: string
): Promise<AcneSeverityResult> {
  console.log('📊 Classifying acne severity...');
  
  try {
    const results = await callHuggingFaceAPI(
      huggingFace.acneSeverityModel,
      imageUri
    );

    console.log('HuggingFace severity results:', results);

    const topResult = results[0];
    
    // Extract level from label
    let level = 0;
    const labelLower = topResult.label.toLowerCase();
    
    if (labelLower.includes('clear')) {
      level = -1;
    } else if (labelLower.includes('occasional')) {
      level = 0;
    } else {
      const match = topResult.label.match(/(-?\d+)/);
      if (match) {
        level = parseInt(match[1], 10);
      }
    }

    level = Math.max(-1, Math.min(4, level));

    const severityInfo = ACNE_SEVERITY_LEVELS[String(level) as keyof typeof ACNE_SEVERITY_LEVELS];

    return {
      level,
      label: severityInfo.label,
      color: severityInfo.color,
      confidence: topResult.score,
      description: severityInfo.description,
      recommendations: severityInfo.recommendations,
    };
  } catch (error) {
    console.error('❌ Acne severity classification error:', error);
    throw error;
  }
}

/**
 * Classify skin type using skin-type-classifier model
 */
export async function classifySkinType(
  imageUri: string
): Promise<SkinTypeResult> {
  console.log('🧴 Classifying skin type...');
  
  try {
    const results = await callHuggingFaceAPI(
      huggingFace.skinTypeModel,
      imageUri
    );

    const topResult = results[0];
    const type = topResult.label.toLowerCase() as 'dry' | 'oily';
    
    const typeInfo = SKIN_TYPES[type];

    return {
      type,
      label: typeInfo.label,
      confidence: topResult.score,
      description: typeInfo.description,
      recommendations: typeInfo.recommendations,
    };
  } catch (error) {
    console.error('❌ Skin type classification error:', error);
    throw error;
  }
}

/**
 * Run both classifications in parallel
 */
export async function classifyAll(imageUri: string): Promise<{
  severity: AcneSeverityResult;
  skinType: SkinTypeResult;
}> {
  const [severity, skinType] = await Promise.all([
    classifyAcneSeverity(imageUri),
    classifySkinType(imageUri),
  ]);

  return { severity, skinType };
}
