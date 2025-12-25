// File: components/GifPlayer.tsx
// Animate frame sequence to create GIF-like playback

import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { GifData } from '../app/utils/gifCreator';

interface GifPlayerProps {
  gifData: GifData;
  width?: number;
  height?: number;
  autoPlay?: boolean;
  loop?: boolean;
}

export default function GifPlayer({
  gifData,
  width = 320,
  height = 426,
  autoPlay = true,
  loop = true,
}: GifPlayerProps) {
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Animation loop
  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentFrame((prev) => {
          const next = prev + 1;
          
          if (next >= gifData.frames.length) {
            if (loop) {
              return 0; // Loop back to start
            } else {
              setIsPlaying(false); // Stop at end
              return prev;
            }
          }
          
          return next;
        });
      }, gifData.frameDelay);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPlaying, gifData.frameDelay, gifData.frames.length, loop]);

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const restart = () => {
    setCurrentFrame(0);
    setIsPlaying(true);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.imageContainer, { width, height }]}>
        <Image
          source={{ uri: gifData.frames[currentFrame] }}
          style={{ width, height }}
          resizeMode="cover"
        />
        
        {/* Frame counter */}
        <View style={styles.frameCounter}>
          <Text style={styles.frameCounterText}>
            {currentFrame + 1} / {gifData.frames.length}
          </Text>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={togglePlayPause}
        >
          <Ionicons 
            name={isPlaying ? 'pause' : 'play'} 
            size={20} 
            color="#E1E0DC" 
            style={styles.controlIcon}
          />
          <Text style={styles.controlButtonText}>
            {isPlaying ? 'Pause' : 'Play'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.controlButton}
          onPress={restart}
        >
          <Ionicons 
            name="reload" 
            size={20} 
            color="#E1E0DC"
            style={styles.controlIcon}
          />
          <Text style={styles.controlButtonText}>Restart</Text>
        </TouchableOpacity>
      </View>

      {/* Info */}
      <Text style={styles.info}>
       ✨ {gifData.totalDuration}ms • {Math.round(1000 / gifData.frameDelay)} FPS ✨
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  imageContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
    position: 'relative',
  },
  frameCounter: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  frameCounterText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  controls: {
    flexDirection: 'row',
    marginTop: 16,
    gap: 12,
  },
  controlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2E3326',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  controlIcon: {
    marginRight: 4,
  },
  controlButtonText: {
    color: '#E1E0DC',
    fontSize: 16,
    fontWeight: '600',
  },
  info: {
    marginTop: 12,
    color: '#666',
    fontSize: 12,
    fontStyle: 'italic',

  },
});