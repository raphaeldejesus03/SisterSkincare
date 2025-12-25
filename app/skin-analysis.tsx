// app/skin-analysis.tsx

import { detectSkinIssues } from '@/app/utils/skinAnalysis';
import { AnalysisStatus, SkinAnalysisResult } from '@/app/utils/skinAnalysis/types';
import { DetectionOverlay } from '@/components/SkinAnalysis/DetectionOverlay';
import ResultsCard from '@/components/SkinAnalysis/ResultsCard';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export default function SkinAnalysisScreen() {
  // State
  const [status, setStatus] = useState<AnalysisStatus>('idle');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [results, setResults] = useState<SkinAnalysisResult | null>(null);
  const [permission, requestPermission] = useCameraPermissions();

  // Refs
  const cameraRef = useRef<CameraView>(null);

  // Analyze image
  const analyzeImage = async (uri: string) => {
    try {
      setStatus('analyzing');
      setImageUri(uri);

      const analysisResults = await detectSkinIssues(uri);
      
      setResults(analysisResults);
      setStatus('complete');
    } catch (error) {
      console.error('Analysis error:', error);
      setStatus('error');
      Alert.alert(
        'Analysis Failed',
        'Unable to analyze image. Please try again.',
        [{ text: 'OK', onPress: () => setStatus('idle') }]
      );
    }
  };

  // Take photo
  const takePhoto = async () => {
    if (!cameraRef.current) return;

    try {
      setStatus('capturing');
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });

      if (photo?.uri) {
        await analyzeImage(photo.uri);
      }
    } catch (error) {
      console.error('Capture error:', error);
      setStatus('error');
    }
  };

  // Pick from gallery
  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: true,
        aspect: [1, 1],
      });

      if (!result.canceled && result.assets[0]) {
        await analyzeImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Picker error:', error);
    }
  };

  // Reset
  const reset = () => {
    setStatus('idle');
    setImageUri(null);
    setResults(null);
  };

  // Permission check
  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>Camera Access</Text>
          <Text style={styles.permissionText}>
            We need camera access to analyze your skin.
          </Text>
          <Pressable style={styles.button} onPress={requestPermission}>
            <Text style={styles.buttonText}>Grant Permission</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // Results screen
  if (status === 'complete' && results && imageUri) {
    const displaySize = 300;
    const aspectRatio = results.imageHeight / results.imageWidth;
    const displayHeight = displaySize * aspectRatio;

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: '#fff' }]}>
        <ScrollView>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Analysis Results</Text>
          </View>

          {/* Image with Overlay */}
          <View style={styles.imageContainer}>
            <View style={{ width: displaySize, height: displayHeight }}>
              <Image
                source={{ uri: imageUri }}
                style={{ width: displaySize, height: displayHeight }}
                resizeMode="contain"
              />
              <DetectionOverlay
                detections={results.detections}
                imageWidth={results.imageWidth}
                imageHeight={results.imageHeight}
                displayWidth={displaySize}
                displayHeight={displayHeight}
                showLabels={results.totalCount <= 10}
              />
            </View>
          </View>

          {/* Results Card */}
          <ResultsCard skinResults={results} />

          {/* Actions */}
          <View style={styles.actions}>
            <Pressable style={styles.secondaryButton} onPress={reset}>
              <Text style={styles.secondaryButtonText}>New Analysis</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Analyzing screen
  if (status === 'analyzing' || status === 'capturing') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.analyzingText}>
            {status === 'capturing' ? 'Capturing...' : 'Analyzing your skin...'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Camera screen (default)
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="front"
        >
          {/* Guide overlay */}
          <View style={styles.guideContainer}>
            <View style={styles.guideFrame} />
            <Text style={styles.guideText}>
              Position your face in the frame
            </Text>
          </View>
        </CameraView>

        {/* Controls */}
        <View style={styles.controls}>
          <Pressable style={styles.galleryButton} onPress={pickImage}>
            <Text style={styles.galleryIcon}>🖼️</Text>
            <Text style={styles.galleryLabel}>Gallery</Text>
          </Pressable>

          <Pressable style={styles.captureButton} onPress={takePhoto}>
            <View style={styles.captureInner} />
          </Pressable>

          <View style={styles.spacer} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#fff',
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  permissionText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  button: {
    backgroundColor: '#4CAF50',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  guideContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  guideFrame: {
    width: 250,
    height: 320,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
    borderRadius: 125,
  },
  guideText: {
    color: '#fff',
    fontSize: 14,
    marginTop: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 24,
    backgroundColor: '#000',
  },
  galleryButton: {
    alignItems: 'center',
    width: 60,
  },
  galleryIcon: {
    fontSize: 28,
  },
  galleryLabel: {
    color: '#fff',
    fontSize: 11,
    marginTop: 4,
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#fff',
  },
  spacer: {
    width: 60,
  },
  header: {
    padding: 16,
    backgroundColor: '#fff',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  imageContainer: {
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  actions: {
    padding: 16,
  },
  secondaryButton: {
    backgroundColor: '#f0f0f0',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  analyzingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
});
