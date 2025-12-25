// File: app/(auth)/camera-capture.tsx (Video Recording with Face Mesh + Skin Analysis)

import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Stop } from 'react-native-svg';
import GifPlayer from '../../components/gifPlayer';
import { DetectionOverlay } from '../../components/SkinAnalysis/DetectionOverlay';
import ResultsCard from '../../components/SkinAnalysis/ResultsCard';
import { colors } from '../../constants/theme';
import { createAnimatedSequence, GifData } from '../utils/gifCreator';
import { detectSkinIssues, SkinAnalysisResult } from '../utils/skinAnalysis';
import { extractKeyFrames, saveVideoData } from '../utils/videoProcessing';

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

const RECORDING_DURATION = 5000; // 5 seconds

export default function CameraCapture() {
  const { user } = useUser();
  const [permission, requestPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreatingGif, setIsCreatingGif] = useState(false);
  const [isAnalyzingSkin, setIsAnalyzingSkin] = useState(false);
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [recordingComplete, setRecordingComplete] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [testKeyFrames, setTestKeyFrames] = useState<string[]>([]);
  const [gifData, setGifData] = useState<GifData | null>(null);
  const [skinResults, setSkinResults] = useState<SkinAnalysisResult | null>(null);
  const [analyzedFrameUri, setAnalyzedFrameUri] = useState<string | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const cameraRef = useRef<CameraView>(null);
  const guideOpacity = useRef(new Animated.Value(1)).current;
  const scanProgress = useRef(new Animated.Value(0)).current;
  const glowOpacity = useRef(new Animated.Value(0.5)).current;

  // Calculate the circumference of the ellipse
  const rx = 122;
  const ry = 147;
  const circumference = Math.PI * Math.sqrt(2 * (rx * rx + ry * ry));

  // Animate the progress bar tracing around the perimeter ONLY during recording
  useEffect(() => {
    let hapticInterval: NodeJS.Timeout | undefined;
    let countdownInterval: NodeJS.Timeout | undefined;
    
    if (isRecording) {
      // Reset progress to start
      scanProgress.setValue(0);
      
      // Animate from 0 to full circumference over 5 seconds
      Animated.timing(scanProgress, {
        toValue: 1,
        duration: RECORDING_DURATION,
        useNativeDriver: true,
      }).start();
      
      // Pulse the glow effect
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowOpacity, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: 0.5,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
      
      // Continuous haptic feedback while recording
      hapticInterval = setInterval(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }, 500);

      // Countdown timer
      let timeLeft = 5;
      setCountdown(5);
      countdownInterval = setInterval(() => {
        timeLeft -= 1;
        setCountdown(timeLeft);
        if (timeLeft <= 0) {
          clearInterval(countdownInterval!);
        }
      }, 1000);
    } else {
      // Stop animations when not recording
      glowOpacity.stopAnimation();
      glowOpacity.setValue(0.5);
    }
    
    // Cleanup function - clear BOTH intervals
    return () => {
      if (hapticInterval) {
        clearInterval(hapticInterval);
      }
      if (countdownInterval) {
        clearInterval(countdownInterval);
      }
    };
  }, [isRecording, scanProgress, glowOpacity]);

  const toggleCameraFacing = useCallback(() => {
    setFacing(current => (current === 'front' ? 'back' : 'front'));
  }, []);

  const processVideoWithFaceMesh = useCallback(async (videoUri: string) => {
    setIsProcessing(true);
    setAnalysisError(null);
    
    try {
      console.log('🎬 Processing video - extracting frames...');
      
      // STEP 1: Extract 10 key frames at 500ms intervals
      console.log('📸 Extracting 10 key frames from video...');
      const keyFrames = await extractKeyFrames(videoUri, 500);
      console.log(`✅ Extracted ${keyFrames.length} key frames`);
      
      // Save frames to AsyncStorage
      await saveVideoData(videoUri, keyFrames);
      setTestKeyFrames(keyFrames);
      
      // STEP 2: Create animated GIF from frames
      console.log('🎨 Creating GIF animation...');
      setIsCreatingGif(true);
      
      const gifSequence = await createAnimatedSequence(keyFrames, 200);
      setGifData(gifSequence);
      
      setIsCreatingGif(false);
      console.log('✅ GIF CREATION COMPLETE!');
      
      // STEP 3: Run skin analysis on the best frame (middle frame)
      console.log('🔬 Starting skin analysis...');
      setIsAnalyzingSkin(true);
      
      // Pick the middle frame (frame 5 of 10) for best face positioning
      const bestFrameIndex = Math.floor(keyFrames.length / 2);
      const bestFrame = keyFrames[bestFrameIndex];
      console.log(`📊 Analyzing frame ${bestFrameIndex + 1} of ${keyFrames.length}`);
      
      try {
        const results = await detectSkinIssues(bestFrame);
        setSkinResults(results);
        setAnalyzedFrameUri(bestFrame);
        console.log('✅ SKIN ANALYSIS COMPLETE!');
        console.log(`   Found ${results.totalCount} skin concerns`);
        console.log(`   Severity: ${results.severity.label}`);
      } catch (skinError: any) {
        console.error('❌ Skin analysis failed:', skinError);
        setAnalysisError(skinError.message || 'Skin analysis failed');
        // Continue anyway - we still have the GIF
      }
      
      setIsAnalyzingSkin(false);
      
      return { videoUri, keyFrames, gifSequence };
    } catch (error) {
      console.error('❌ Error processing video:', error);
      setIsCreatingGif(false);
      setIsAnalyzingSkin(false);
      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleStartRecording = useCallback(async () => {
    if (!cameraRef.current || isRecording) return;

    try {
      setIsRecording(true);
      setRecordingComplete(false);
      setSkinResults(null);
      setAnalysisError(null);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      console.log('Starting video recording...');
      
      const video = await cameraRef.current.recordAsync({
        maxDuration: 5,
      });

      console.log('Recording complete!');
      setIsRecording(false);
      setRecordingComplete(true);

      if (video) {
        console.log('Video recorded successfully:', video.uri);
        await processVideoWithFaceMesh(video.uri);
        console.log('✅ All processing complete!');
      }
    } catch (error: any) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      console.error('Recording error:', error);
      
      Alert.alert(
        'Recording Failed', 
        `Error: ${error?.message || 'Unknown error'}. Please try again.`
      );
      setIsRecording(false);
      setRecordingComplete(false);
    }
  }, [cameraRef, isRecording, processVideoWithFaceMesh]);

  const handleStopRecording = useCallback(async () => {
    if (!cameraRef.current || !isRecording) return;
    
    try {
      await cameraRef.current.stopRecording();
      console.log('Recording stopped');
    } catch (error) {
      console.error('Error stopping recording:', error);
    }
  }, [cameraRef, isRecording]);

  const handleSkip = useCallback(() => {
    Alert.alert(
      'Skip Video?',
      'Skipping will give you less accurate skin analysis. Continue anyway?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Skip', 
          style: 'destructive', 
          onPress: async () => {
            if (user) {
              await user.update({
                unsafeMetadata: {
                  ...user.unsafeMetadata,
                  videoCompleted: false,
                  videoSkipped: true,
                },
              });
            }
            router.replace('/(tabs)');
          }
        },
      ]
    );
  }, [user]);

  const handleReset = useCallback(() => {
    setTestKeyFrames([]);
    setGifData(null);
    setSkinResults(null);
    setAnalyzedFrameUri(null);
    setAnalysisError(null);
    setRecordingComplete(false);
  }, []);

  // TEST: Pick a photo from gallery to test skin analysis
  const handleTestWithPhoto = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: true,
        aspect: [3, 4],
      });

      if (!result.canceled && result.assets[0]) {
        console.log('📸 Testing with uploaded photo...');
        setIsAnalyzingSkin(true);
        setAnalysisError(null);

        const photoUri = result.assets[0].uri;
        setAnalyzedFrameUri(photoUri);

        try {
          const results = await detectSkinIssues(photoUri);
          setSkinResults(results);
          console.log('✅ TEST ANALYSIS COMPLETE!');
          console.log(`   Found ${results.totalCount} skin concerns`);
          console.log(`   Severity: ${results.severity.label}`);
          console.log('   Detections:', JSON.stringify(results.detections, null, 2));
        } catch (error: any) {
          console.error('❌ Test analysis failed:', error);
          setAnalysisError(error.message || 'Analysis failed');
        }

        setIsAnalyzingSkin(false);
      }
    } catch (error) {
      console.error('Error picking image:', error);
    }
  }, []);

  const handleContinue = useCallback(async () => {
    // TODO: Save skin results to user metadata if needed
    if (user && skinResults) {
      try {
        await user.update({
          unsafeMetadata: {
            ...user.unsafeMetadata,
            lastSkinAnalysis: {
              totalCount: skinResults.totalCount,
              severity: skinResults.severity,
              countByClass: skinResults.countByClass,
              analyzedAt: skinResults.analyzedAt.toISOString(),
            },
            videoCompleted: true,
          },
        });
      } catch (error) {
        console.error('Error saving skin analysis:', error);
      }
    }
    router.replace('/(tabs)/analysis');
  }, [user, skinResults]);

  // Calculate stroke-dashoffset for the progress animation
  const strokeDashoffset = scanProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  if (!permission || !micPermission) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.secondary} />
      </View>
    );
  }

  if (!permission.granted || !micPermission.granted) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.permissionText}>We need camera and microphone access to record your video</Text>
        <TouchableOpacity 
          style={styles.permissionButton} 
          onPress={async () => {
            await requestPermission();
            await requestMicPermission();
          }}
        >
          <Text style={styles.permissionButtonText}>Grant Permissions</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Processing states
  if (isProcessing || isCreatingGif || isAnalyzingSkin) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.secondary} />
        <Text style={styles.savingText}>
          {isAnalyzingSkin 
            ? 'Analyzing your skin...' 
            : isCreatingGif 
              ? 'Creating GIF...' 
              : 'Processing video...'}
        </Text>
        <Text style={styles.processingSubtext}>
          {isAnalyzingSkin 
            ? 'Detecting skin concerns' 
            : isCreatingGif 
              ? 'Preparing animated frames' 
              : 'Extracting key frames'}
        </Text>
        
        {/* Progress indicator */}
        <View style={styles.progressSteps}>
          <View style={[styles.progressStep, styles.progressStepComplete]}>
            <Text style={styles.progressStepText}>1</Text>
          </View>
          <View style={[styles.progressLine, isCreatingGif || isAnalyzingSkin ? styles.progressLineComplete : null]} />
          <View style={[styles.progressStep, (isCreatingGif || isAnalyzingSkin) ? styles.progressStepComplete : styles.progressStepPending]}>
            <Text style={styles.progressStepText}>2</Text>
          </View>
          <View style={[styles.progressLine, isAnalyzingSkin ? styles.progressLineComplete : null]} />
          <View style={[styles.progressStep, isAnalyzingSkin ? styles.progressStepComplete : styles.progressStepPending]}>
            <Text style={styles.progressStepText}>3</Text>
          </View>
        </View>
        <View style={styles.progressLabels}>
          <Text style={styles.progressLabel}>Extract</Text>
          <Text style={styles.progressLabel}>GIF</Text>
          <Text style={styles.progressLabel}>Analyze</Text>
        </View>
      </View>
    );
  }

  // RESULTS: Show animated GIF and skin analysis results
  // Also show if we have skin results from photo test (no GIF)
  if ((gifData && testKeyFrames.length > 0) || (skinResults && analyzedFrameUri && !gifData)) {
    const isPhotoTest = !gifData; // True if testing with uploaded photo
    
    return (
      <ScrollView style={styles.scrollContainer} contentContainerStyle={styles.testContainer}>
        <Image 
          source={require('../../assets/images/Sister-Skincare-Logo-1.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        
        {/* Animated GIF Player - only if we have GIF data */}
        {gifData && (
          <View style={styles.testSection}>
            <Text style={styles.testNote}>
              Skincare is self-care 💗
            </Text>
            <View style={styles.gifPlayerContainer}>
              <GifPlayer 
                gifData={gifData}
                width={280}
                height={373}
                autoPlay={true}
                loop={true}
              />
            </View>
          </View>
        )}

        {/* Photo Test Mode Header */}
        {isPhotoTest && (
          <View style={styles.testSection}>
            <Text style={styles.testModeTitle}>📸 Photo Test Mode</Text>
            <Text style={styles.testNote}>
              Testing skin analysis with uploaded photo
            </Text>
          </View>
        )}

        {/* Skin Analysis Results */}
        {skinResults && (
          <View style={styles.analysisSection}>
            <Text style={styles.analysisSectionTitle}>Skin Analysis</Text>
            
            {/* Analyzed Frame with Detection Overlay */}
            {analyzedFrameUri && skinResults.totalCount > 0 && (
              <View style={styles.analyzedFrameContainer}>
                <Text style={styles.analyzedFrameLabel}>Detected Areas</Text>
                <View style={styles.frameWithOverlay}>
                  <Image 
                    source={{ uri: analyzedFrameUri }} 
                    style={styles.analyzedFrame}
                    resizeMode="contain"
                  />
                  <DetectionOverlay
                    detections={skinResults.detections}
                    imageWidth={skinResults.imageWidth}
                    imageHeight={skinResults.imageHeight}
                    displayWidth={280}
                    displayHeight={373}
                    showLabels={skinResults.totalCount <= 15}
                    showConfidence={false}
                  />
                </View>
              </View>
            )}
            
            <ResultsCard skinResults={skinResults} />
          </View>
        )}

        {/* Analysis Error */}
        {analysisError && !skinResults && (
          <View style={styles.errorContainer}>
            <Ionicons name="warning-outline" size={24} color={colors.accent1} />
            <Text style={styles.errorText}>
              Could not analyze skin: {analysisError}
            </Text>
            <Text style={styles.errorSubtext}>
              You can still continue and try again later
            </Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.testActions}>
          <TouchableOpacity 
            style={styles.testButton}
            onPress={handleReset}
          >
            <Ionicons name="refresh-outline" size={20} color={colors.secondary} style={{ marginRight: 8 }} />
            <Text style={styles.testButtonText}>Record Again</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.testButton, styles.testButtonPrimary]}
            onPress={handleContinue}
          >
            <Text style={styles.testButtonTextPrimary}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color={colors.primary} style={{ marginLeft: 8 }} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (isSaving) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.secondary} />
        <Text style={styles.savingText}>Saving your scan...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFillObject}
        facing={facing}
        mode="video"
      >
        <View style={styles.overlay}>
          {/* Face Guide with Progress Bar Tracing Perimeter */}
          <View style={styles.faceGuideContainer}>
            {/* SVG Progress Bar Tracing the Perimeter */}
            <View style={styles.progressOverlay}>
              <Svg height="300" width="300" viewBox="0 0 300 300">
                <Defs>
                  {/* Gradient for scanning state */}
                  <LinearGradient id="scanGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor={colors.accent1} stopOpacity="1" />
                    <Stop offset="50%" stopColor={colors.accent2} stopOpacity="1" />
                    <Stop offset="100%" stopColor={colors.accent3} stopOpacity="1" />
                  </LinearGradient>
                  
                  {/* Gradient for ready state */}
                  <LinearGradient id="readyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <Stop offset="0%" stopColor={colors.accent3} stopOpacity="1" />
                    <Stop offset="50%" stopColor={colors.accent2} stopOpacity="1" />
                    <Stop offset="100%" stopColor={colors.accent1} stopOpacity="1" />
                  </LinearGradient>
                </Defs>
                
                {/* Background dashed guide ellipse */}
                <Ellipse
                  cx="150"
                  cy="150"
                  rx="122"
                  ry="147"
                  stroke={recordingComplete ? "url(#readyGradient)" : "url(#scanGradient)"}
                  strokeWidth="3"
                  fill="none"
                  strokeDasharray={!isRecording && !recordingComplete ? "8,4" : "0"}
                  opacity={guideOpacity as any}
                />
                
                {/* Glow layer (underneath) - only during recording */}
                {isRecording && (
                  <AnimatedEllipse
                    cx="150"
                    cy="150"
                    rx="122"
                    ry="147"
                    stroke="url(#scanGradient)"
                    strokeWidth="12"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    transform="rotate(-90 150 150)"
                    opacity={glowOpacity.interpolate({
                      inputRange: [0.5, 1],
                      outputRange: [0.3, 0.6],
                    })}
                  />
                )}
                
                {/* Main progress ellipse that traces around the border - only during recording */}
                {isRecording && (
                  <AnimatedEllipse
                    cx="150"
                    cy="150"
                    rx="122"
                    ry="147"
                    stroke="url(#readyGradient)"
                    strokeWidth="6"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    transform="rotate(-90 150 150)"
                    opacity={1}
                  />
                )}
              </Svg>
            </View>
          </View>
          
          {isRecording ? (
            <View style={[styles.feedbackContainer, styles.feedbackContainerRecording]}>
              <Text style={styles.feedbackText}>◉ Recording... {countdown}s</Text>
            </View>
          ) : recordingComplete ? (
            <View style={[styles.feedbackContainer, styles.feedbackContainerComplete]}>
              <Text style={styles.feedbackText}>✓ Scan Complete!</Text>
            </View>
          ) : (
            <View style={[styles.feedbackContainer, styles.feedbackContainerReady]}>
              <Text style={styles.feedbackText}>Ready to record</Text>
            </View>
          )}
        </View>
      </CameraView>

      {/* Header with skip button */}
      <View style={styles.header}>
        <View style={styles.progressContainer} />
        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom section */}
      <View style={styles.bottomSection}>
        <View style={styles.instructionsContainer}>
          <Text style={styles.photoLabel}>Face Scan</Text>
          <Text style={styles.instruction}>
            {isRecording ? 'Move your head in a circular motion' : 'Position your face in the circle'}
          </Text>
        </View>

        <View style={styles.controls}>
          <View style={styles.leftControl}>
            {/* TEST: Upload photo button */}
            {!isRecording && (
              <TouchableOpacity style={styles.testUploadButton} onPress={handleTestWithPhoto}>
                <Ionicons name="images-outline" size={24} color="white" />
                <Text style={styles.testUploadText}>Test</Text>
              </TouchableOpacity>
            )}
          </View>
          
          <TouchableOpacity
            style={[
              styles.captureButton,
              isRecording && styles.captureButtonRecording,
              !isRecording && !recordingComplete && styles.captureButtonReady,
            ]}
            onPress={isRecording ? handleStopRecording : handleStartRecording}
            disabled={recordingComplete || isProcessing}
          >
            {isRecording ? (
              <View style={styles.stopIcon} />
            ) : (
              <View style={[
                styles.captureButtonInner,
                !recordingComplete && styles.captureButtonInnerReady,
              ]} />
            )}
          </TouchableOpacity>
          
          <View style={styles.rightControl}>
            {!isRecording && (
              <TouchableOpacity style={styles.flipButton} onPress={toggleCameraFacing}>
                <Ionicons name="camera-reverse-outline" size={28} color="white" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 200,
    height: 90,
    alignSelf: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  progressContainer: {
    flex: 1,
    marginRight: 20,
  },
  skipButton: {
    padding: 8,
  },
  skipText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
    paddingBottom: 200,
  },
  faceGuideContainer: {
    width: 300,
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressOverlay: {
    width: 300,
    height: 300,
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  feedbackContainer: {
    position: 'absolute',
    top: -80,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  feedbackContainerReady: {
    backgroundColor: 'rgba(0, 200, 100, 0.8)',
  },
  feedbackContainerRecording: {
    backgroundColor: 'rgba(255, 50, 50, 0.8)',
  },
  feedbackContainerComplete: {
    backgroundColor: 'rgba(0, 200, 100, 0.9)',
  },
  feedbackText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  bottomSection: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  instructionsContainer: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  photoLabel: {
    color: 'white',
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 8,
  },
  instruction: {
    color: 'white',
    fontSize: 16,
    opacity: 0.8,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 20,
  },
  leftControl: {
    position: 'absolute',
    left: 20,
    width: 80,
    alignItems: 'center',
  },
  testUploadButton: {
    alignItems: 'center',
    padding: 8,
  },
  testUploadText: {
    color: 'white',
    fontSize: 11,
    marginTop: 4,
  },
  rightControl: {
    position: 'absolute',
    right: 20,
    width: 80,
    alignItems: 'flex-end',
  },
  flipButton: {
    padding: 8,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: colors.secondary,
  },
  captureButtonReady: {
    borderColor: colors.accent1,
    shadowColor: colors.accent1,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8,
  },
  captureButtonRecording: {
    borderColor: '#FF3232',
    backgroundColor: 'rgba(255, 50, 50, 0.2)',
  },
  captureButtonInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.secondary,
  },
  captureButtonInnerReady: {
    backgroundColor: colors.accent1,
  },
  stopIcon: {
    width: 32,
    height: 32,
    backgroundColor: '#FF3232',
    borderRadius: 4,
  },
  permissionText: {
    color: colors.text,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
    paddingHorizontal: 40,
  },
  permissionButton: {
    backgroundColor: colors.secondary,
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  savingText: {
    color: colors.text,
    fontSize: 18,
    marginTop: 20,
    fontWeight: '600',
  },
  processingSubtext: {
    color: colors.gray,
    fontSize: 14,
    marginTop: 8,
  },
  // Progress steps
  progressSteps: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 30,
  },
  progressStep: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressStepComplete: {
    backgroundColor: colors.accent1,
  },
  progressStepPending: {
    backgroundColor: colors.gray + '50',
  },
  progressStepText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  progressLine: {
    width: 40,
    height: 3,
    backgroundColor: colors.gray + '50',
  },
  progressLineComplete: {
    backgroundColor: colors.accent1,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: 180,
    marginTop: 8,
  },
  progressLabel: {
    color: colors.gray,
    fontSize: 12,
    textAlign: 'center',
    width: 50,
  },
  // Results UI styles
  scrollContainer: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  testContainer: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  testSection: {
    marginBottom: 20,
  },
  gifPlayerContainer: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 16,
  },
  testNote: {
    fontSize: 14,
    color: colors.gray,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  testModeTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.secondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  // Analysis section
  analysisSection: {
    marginTop: 10,
    marginBottom: 20,
  },
  analysisSectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.secondary,
    marginBottom: 10,
    textAlign: 'center',
  },
  // Analyzed frame with overlay
  analyzedFrameContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  analyzedFrameLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  frameWithOverlay: {
    width: 280,
    height: 373,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  analyzedFrame: {
    width: 280,
    height: 373,
    position: 'absolute',
  },
  // Error container
  errorContainer: {
    backgroundColor: colors.accent1 + '20',
    borderRadius: 12,
    padding: 16,
    marginVertical: 16,
    alignItems: 'center',
  },
  errorText: {
    color: colors.accent1,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  errorSubtext: {
    color: colors.gray,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  // Action buttons
  testActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
    marginTop: 20,
    marginBottom: 20,
  },
  testButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: colors.gray + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  testButtonPrimary: {
    backgroundColor: colors.secondary,
  },
  testButtonText: {
    color: colors.secondary,
    fontSize: 16,
    fontWeight: '600',
  },
  testButtonTextPrimary: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
});