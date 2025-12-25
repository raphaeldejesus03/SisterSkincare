// File: utils/gifCreator.ts
// Create animated GIF from 10 video keyframes

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageManipulator } from 'expo-image-manipulator';

export interface GifData {
  frames: string[];
  frameDelay: number;
  totalDuration: number;
  timestamp: string;
}

/**
 * Prepare frames - resize to optimal GIF size
 */
async function prepareFramesForGif(
  frameUris: string[],
  targetWidth: number = 320,
  targetHeight: number = 426
): Promise<string[]> {
  console.log(`📐 Resizing ${frameUris.length} frames for GIF...`);
  
  const resizedFrames: string[] = [];
  
  for (let i = 0; i < frameUris.length; i++) {
    try {
      // Use new ImageManipulator API
      const manipulator = await ImageManipulator.manipulate(frameUris[i]);
      const result = await manipulator
        .resize({ width: targetWidth, height: targetHeight })
        .renderAsync();
      
      // Save to file and get URI
      const savedImage = await result.saveAsync();
      
      resizedFrames.push(savedImage.uri);
      console.log(`✅ Resized frame ${i + 1}/${frameUris.length}`);
    } catch (error) {
      console.error(`Failed to resize frame ${i}:`, error);
      resizedFrames.push(frameUris[i]); // Use original if resize fails
    }
  }
  
  return resizedFrames;
}

/**
 * Create animated sequence data (for playback in app)
 * This creates a JSON file with frame info that can be animated
 */
export async function createAnimatedSequence(
  frameUris: string[],
  frameDelay: number = 200 // 200ms = 5 FPS
): Promise<GifData> {
  try {
    console.log('🎞️ Creating animated sequence...');
    
    // Prepare frames
    const preparedFrames = await prepareFramesForGif(frameUris);
    
    const gifData: GifData = {
      frames: preparedFrames,
      frameDelay,
      totalDuration: preparedFrames.length * frameDelay,
      timestamp: new Date().toISOString(),
    };
    
    // Save to AsyncStorage
    await AsyncStorage.setItem('animated_gif', JSON.stringify(gifData));
    
    console.log('✅ Animated sequence created');
    console.log(`   Total frames: ${preparedFrames.length}`);
    console.log(`   Frame delay: ${frameDelay}ms`);
    console.log(`   Total duration: ${gifData.totalDuration}ms`);
    
    return gifData;
  } catch (error) {
    console.error('Error creating animated sequence:', error);
    throw error;
  }
}

/**
 * Load animated sequence from storage
 */
export async function loadAnimatedSequence(): Promise<GifData | null> {
  try {
    const data = await AsyncStorage.getItem('animated_gif');
    if (data) {
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    console.error('Error loading animated sequence:', error);
    return null;
  }
}

/**
 * Clear animated sequence from storage
 */
export async function clearAnimatedSequence(): Promise<void> {
  await AsyncStorage.removeItem('animated_gif');
}