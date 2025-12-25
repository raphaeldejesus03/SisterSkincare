// File: components/WireframeImage.tsx
// Component to display a wireframe mesh from an image

import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';

interface WireframeImageProps {
  frameUri: string;
  width?: number;
  height?: number;
}

// Generate mock face landmarks (60 points)
function generateFaceLandmarks(width: number, height: number) {
  const centerX = width / 2;
  const centerY = height / 2;
  const landmarks: { x: number; y: number }[] = [];
  
  // Face outline (36 points in ellipse)
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2 - Math.PI / 2; // Start from top
    const radiusX = width * 0.28;
    const radiusY = height * 0.36;
    
    landmarks.push({
      x: centerX + Math.cos(angle) * radiusX,
      y: centerY + Math.sin(angle) * radiusY,
    });
  }
  
  // Left eye (4 points)
  const leftEyeX = width * 0.375;
  const leftEyeY = height * 0.42;
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    landmarks.push({
      x: leftEyeX + Math.cos(angle) * width * 0.04,
      y: leftEyeY + Math.sin(angle) * height * 0.03,
    });
  }
  
  // Right eye (4 points)
  const rightEyeX = width * 0.625;
  const rightEyeY = height * 0.42;
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    landmarks.push({
      x: rightEyeX + Math.cos(angle) * width * 0.04,
      y: rightEyeY + Math.sin(angle) * height * 0.03,
    });
  }
  
  // Nose (4 points)
  landmarks.push(
    { x: centerX, y: height * 0.46 },
    { x: centerX, y: height * 0.54 },
    { x: centerX - width * 0.02, y: height * 0.56 },
    { x: centerX + width * 0.02, y: height * 0.56 }
  );
  
  // Mouth (8 points)
  const mouthY = height * 0.67;
  landmarks.push(
    { x: width * 0.42, y: mouthY },
    { x: centerX, y: mouthY - height * 0.01 },
    { x: width * 0.58, y: mouthY },
    { x: centerX, y: mouthY + height * 0.015 }
  );
  
  landmarks.push(
    { x: width * 0.44, y: mouthY + height * 0.005 },
    { x: centerX, y: mouthY },
    { x: width * 0.56, y: mouthY + height * 0.005 },
    { x: centerX, y: mouthY + height * 0.01 }
  );
  
  return landmarks;
}

// Define connections between landmarks
const CONNECTIONS: [number, number][] = [
  // Face outline
  ...Array.from({ length: 36 }, (_, i): [number, number] => [i, (i + 1) % 36]),
  // Left eye
  [36, 37], [37, 38], [38, 39], [39, 36],
  // Right eye
  [40, 41], [41, 42], [42, 43], [43, 40],
  // Nose
  [44, 45], [45, 46], [46, 47],
  // Outer mouth
  [48, 49], [49, 50], [50, 51], [51, 48],
  // Inner mouth
  [52, 53], [53, 54], [54, 55], [55, 52],
  // Structure
  [36, 44], [40, 44], // Eyes to nose
  [44, 48], [47, 51], // Nose to mouth
];

export default function WireframeImage({ frameUri, width = 120, height = 160 }: WireframeImageProps) {
  // Generate landmarks for this frame
  const landmarks = useMemo(() => generateFaceLandmarks(width, height), [width, height]);
  
  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height}>
        {/* Black background */}
        <Rect width={width} height={height} fill="#000000" />
        
        {/* Draw connections */}
        {CONNECTIONS.map(([start, end], idx) => {
          const p1 = landmarks[start];
          const p2 = landmarks[end];
          if (!p1 || !p2) return null;
          
          return (
            <Line
              key={`line-${idx}`}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          );
        })}
        
        {/* Draw landmark points */}
        {landmarks.map((point, idx) => (
          <Circle
            key={`point-${idx}`}
            cx={point.x}
            cy={point.y}
            r="1.5"
            fill="#FFFFFF"
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#000000',
    borderRadius: 8,
    overflow: 'hidden',
  },
});