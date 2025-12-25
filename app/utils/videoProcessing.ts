// File: utils/videoProcessing.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as VideoThumbnails from 'expo-video-thumbnails';

/**
 * Extract frames from a video at specified intervals
 * @param videoUri - URI of the video file
 * @param frameInterval - Interval between frames in milliseconds (default: 200ms = 5fps)
 * @returns Array of frame URIs
 */
export async function extractFramesFromVideo(
  videoUri: string,
  frameInterval: number = 200
): Promise<string[]> {
  try {
    console.log('Starting frame extraction from video...');
    const frames: string[] = [];
    
    // For a 5-second video at 200ms intervals, we get ~25 frames
    const videoDuration = 5000; // 5 seconds in milliseconds
    const numberOfFrames = Math.floor(videoDuration / frameInterval);
    
    console.log(`Extracting ${numberOfFrames} frames from video...`);
    
    // Extract frames at regular intervals
    for (let i = 0; i < numberOfFrames; i++) {
      const time = i * frameInterval;
      
      try {
        const { uri } = await VideoThumbnails.getThumbnailAsync(videoUri, {
          time,
          quality: 1.0, // Maximum quality
        });
        
        frames.push(uri);
        console.log(`Extracted frame ${i + 1}/${numberOfFrames} at ${time}ms`);
      } catch (error) {
        console.warn(`Failed to extract frame at ${time}ms:`, error);
      }
    }
    
    console.log(`Successfully extracted ${frames.length} frames`);
    return frames;
  } catch (error) {
    console.error('Error extracting frames:', error);
    throw error;
  }
}

/**
 * Extract key frames at larger intervals (every 0.5-1 second)
 * @param videoUri - URI of the video file  
 * @param keyFrameInterval - Interval between key frames in milliseconds (default: 500ms)
 * @returns Array of key frame URIs
 */
export async function extractKeyFrames(
  videoUri: string,
  keyFrameInterval: number = 500
): Promise<string[]> {
  try {
    console.log('Extracting key frames...');
    const keyFrames: string[] = [];
    
    // For a 5-second video at 500ms intervals, we get 10 key frames
    const videoDuration = 5000;
    const numberOfKeyFrames = Math.floor(videoDuration / keyFrameInterval);
    
    for (let i = 0; i < numberOfKeyFrames; i++) {
      const time = i * keyFrameInterval;
      
      try {
        const { uri } = await VideoThumbnails.getThumbnailAsync(videoUri, {
          time,
          quality: 1.0,
        });
        
        keyFrames.push(uri);
        console.log(`Extracted key frame ${i + 1}/${numberOfKeyFrames} at ${time}ms`);
      } catch (error) {
        console.warn(`Failed to extract key frame at ${time}ms:`, error);
      }
    }
    
    console.log(`Successfully extracted ${keyFrames.length} key frames`);
    return keyFrames;
  } catch (error) {
    console.error('Error extracting key frames:', error);
    throw error;
  }
}

/**
 * Save video data to AsyncStorage
 * @param videoUri - URI of the video
 * @param keyFrameUris - Array of key frame URIs
 */
export async function saveVideoData(
  videoUri: string,
  keyFrameUris: string[]
): Promise<void> {
  try {
    const data = {
      videoUri,
      keyFrameUris,
      timestamp: new Date().toISOString(),
    };
    
    await AsyncStorage.setItem('face_scan_data', JSON.stringify(data));
    console.log('✅ Video data saved to AsyncStorage');
  } catch (error) {
    console.error('Error saving video data:', error);
    throw error;
  }
}

/**
 * Load video data from AsyncStorage
 */
export async function loadVideoData(): Promise<{
  videoUri: string;
  keyFrameUris: string[];
  timestamp: string;
} | null> {
  try {
    const data = await AsyncStorage.getItem('face_scan_data');
    if (data) {
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    console.error('Error loading video data:', error);
    return null;
  }
}

/**
 * Clear saved video data
 */
export async function clearVideoData(): Promise<void> {
  try {
    await AsyncStorage.removeItem('face_scan_data');
    console.log('✅ Video data cleared');
  } catch (error) {
    console.error('Error clearing video data:', error);
  }
}