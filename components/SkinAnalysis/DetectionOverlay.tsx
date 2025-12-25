// components/SkinAnalysis/DetectionOverlay.tsx

import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, G, Rect, Text as SvgText } from 'react-native-svg';
import { getClassColor } from '../../app/utils/skinAnalysis/roboflowService';
import { BoundingBox } from '../../app/utils/skinAnalysis/types';

interface Props {
  detections: BoundingBox[];
  imageWidth: number;
  imageHeight: number;
  displayWidth: number;
  displayHeight: number;
  showLabels?: boolean;
  showConfidence?: boolean;
}

export function DetectionOverlay({
  detections,
  imageWidth,
  imageHeight,
  displayWidth,
  displayHeight,
  showLabels = true,
  showConfidence = false,
}: Props) {
  const scaleX = displayWidth / imageWidth;
  const scaleY = displayHeight / imageHeight;

  if (detections.length === 0) return null;

  return (
    <Svg width={displayWidth} height={displayHeight} style={StyleSheet.absoluteFill}>
      {detections.map((d, i) => {
        // Convert center coords to top-left
        const x = (d.x - d.width / 2) * scaleX;
        const y = (d.y - d.height / 2) * scaleY;
        const w = d.width * scaleX;
        const h = d.height * scaleY;
        const color = getClassColor(d.class);
        const isSmall = w < 20 || h < 20;
        const labelText = showConfidence 
          ? `${d.class} ${Math.round(d.confidence * 100)}%` 
          : d.class;

        return (
          <G key={d.detection_id || `detection-${i}`}>
            {isSmall ? (
              // Small detections: show as circles
              <>
                <Circle
                  cx={d.x * scaleX}
                  cy={d.y * scaleY}
                  r={8}
                  stroke={color}
                  strokeWidth={2}
                  fill={`${color}40`}
                />
                <Circle
                  cx={d.x * scaleX}
                  cy={d.y * scaleY}
                  r={3}
                  fill={color}
                />
              </>
            ) : (
              // Larger detections: show as rectangles
              <Rect
                x={x}
                y={y}
                width={w}
                height={h}
                stroke={color}
                strokeWidth={2}
                fill={`${color}20`}
                rx={4}
              />
            )}
            
            {/* Labels */}
            {showLabels && !isSmall && (
              <>
                <Rect
                  x={x}
                  y={Math.max(0, y - 18)}
                  width={Math.max(50, labelText.length * 7)}
                  height={16}
                  fill={color}
                  rx={2}
                />
                <SvgText
                  x={x + 3}
                  y={Math.max(12, y - 5)}
                  fill="white"
                  fontSize={10}
                  fontWeight="bold"
                >
                  {labelText}
                </SvgText>
              </>
            )}
          </G>
        );
      })}
    </Svg>
  );
}
