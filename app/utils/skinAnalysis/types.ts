// utils/skinAnalysis/types.ts

/**
 * Bounding box detection result from YOLO/Roboflow
 */
export interface BoundingBox {
  x: number;           // Center X coordinate
  y: number;           // Center Y coordinate
  width: number;       // Box width
  height: number;      // Box height
  confidence: number;  // Detection confidence (0-1)
  class: string;       // Class name (e.g., "acne", "blackhead")
  class_id?: number;
  detection_id?: string;
}

/**
 * Raw response from Roboflow detection API
 */
export interface RoboflowResponse {
  predictions: BoundingBox[];
  image?: {
    width: number;
    height: number;
  };
}

/**
 * Acne severity classification result
 */
export interface AcneSeverityResult {
  level: number;       // 0 (clear) to 4 (very severe)
  label: string;       // Human-readable label
  color: string;       // UI color for display
  confidence?: number; // Classification confidence (0-1) - for future HF integration
  description?: string;
  recommendations?: string[];
}

/**
 * Skin type classification result (for future HuggingFace integration)
 */
export interface SkinTypeResult {
  type: 'dry' | 'oily' | 'combination' | 'normal' | 'unknown';
  label: string;
  confidence: number;
  description?: string;
  recommendations?: string[];
}

/**
 * Complete skin analysis result
 */
export interface SkinAnalysisResult {
  // Acne detection results
  detections: BoundingBox[];
  totalCount: number;

  // Classification results
  severity: AcneSeverityResult;
  skinType?: SkinTypeResult;  // Optional until HF integration works

  // Image metadata
  imageWidth: number;
  imageHeight: number;

  // Breakdown by type
  countByClass: Record<string, number>;

  // Timestamp
  analyzedAt: Date;

  // Extended analysis from Sister Skincare API
  skinTypeAnalysis?: {
    type: 'dry' | 'oily' | 'normal' | 'combination';
    confidence: number;
    rawScores: Array<{ label: string; score: number }>;
  };
  wrinkleAnalysis?: {
    hasWrinkles: boolean;
    confidence: number;
    rawScores: Array<{ label: string; score: number }>;
  };
  acneAnalysis?: {
    level: number;
    label: string;
    confidence: number;
    rawScores: Array<{ label: string; score: number }>;
  };
}

/**
 * Analysis status for loading states
 */
export type AnalysisStatus = 
  | 'idle'
  | 'capturing'
  | 'processing'
  | 'detecting'
  | 'classifying'
  | 'analyzing'
  | 'complete'
  | 'error';

/**
 * Error types for skin analysis
 */
export interface SkinAnalysisError {
  type: 'network' | 'api' | 'image' | 'unknown';
  message: string;
  details?: string;
}

/**
 * History entry for progress tracking
 */
export interface SkinAnalysisHistoryEntry {
  id: string;
  oderId?: string;
  imageUri: string;
  thumbnailUri?: string;
  results: SkinAnalysisResult;
  notes?: string;
  createdAt: Date;
}

/**
 * Camera capture options
 */
export interface CaptureOptions {
  quality: number;      // 0-1
  base64: boolean;
  skipProcessing?: boolean;
}

/**
 * Hugging Face API response for image classification
 */
export interface HuggingFaceClassificationResponse {
  label: string;
  score: number;
}

/**
 * Props for the detection overlay component
 */
export interface DetectionOverlayProps {
  detections: BoundingBox[];
  imageWidth: number;
  imageHeight: number;
  displayWidth: number;
  displayHeight: number;
  showLabels?: boolean;
  showConfidence?: boolean;
}
