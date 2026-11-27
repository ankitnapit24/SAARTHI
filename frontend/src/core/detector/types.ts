/**
 * Type definitions for Object Detection in SAARTHI SEE Module.
 */

export type SpatialZone = 'left' | 'center' | 'right';

export interface BoundingBoxPixel {
  x: number;      // Top-left X in original image pixels
  y: number;      // Top-left Y in original image pixels
  width: number;  // Box width in original image pixels
  height: number; // Box height in original image pixels
}

export interface DetectedObject {
  id: string;
  classId: number;
  label: string;
  confidence: number; // 0 to 1
  bbox: BoundingBoxPixel;
  normalizedBbox: {
    x: number;      // 0 to 1
    y: number;      // 0 to 1
    width: number;  // 0 to 1
    height: number; // 0 to 1
  };
  zone: SpatialZone;
  /**
   * Apparent 2D bounding box area ratio relative to image frame.
   * NOTE: This indicates visual size within the 2D viewfinder only.
   * It does NOT estimate physical distance (single camera without depth estimation).
   */
  apparentSize: 'large' | 'medium' | 'small';
}

export interface DetectionResult {
  objects: DetectedObject[];
  inferenceTimeMs: number;
  preprocessTimeMs: number;
  nmsTimeMs: number;
  totalTimeMs: number;
  imageWidth: number;
  imageHeight: number;
}

export interface DetectorConfig {
  confidenceThreshold?: number; // default: 0.35
  iouThreshold?: number;        // default: 0.45
  maxDetections?: number;       // default: 20
  modelPath?: string;
}
