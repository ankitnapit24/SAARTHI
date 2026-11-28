/**
 * DetectorEngine: Manages local ONNX Runtime Web session for real-time object detection.
 */

import * as ort from 'onnxruntime-web';
import { COCO_CLASSES } from './cocoClasses';
import { ImageLetterboxer } from './letterbox';
import { CandidateBox, applyNMS } from './nms';
import {
  DetectedObject,
  DetectionResult,
  DetectorConfig,
  SpatialZone,
} from './types';

// Configure ONNX Runtime WebAssembly environment paths and assets
if (typeof window !== 'undefined') {
  ort.env.wasm.wasmPaths = '/';
  if (!window.crossOriginIsolated) {
    ort.env.wasm.numThreads = 1;
  } else {
    ort.env.wasm.numThreads = Math.min(2, navigator.hardwareConcurrency || 1);
  }
  ort.env.wasm.simd = true;
}

export class DetectorEngine {
  private static instance: DetectorEngine;
  private session: ort.InferenceSession | null = null;
  private isInitializing = false;
  private isRunning = false;
  private modelUrl = '/models/yolov8n.onnx';

  private constructor() {}

  public static getInstance(): DetectorEngine {
    if (!DetectorEngine.instance) {
      DetectorEngine.instance = new DetectorEngine();
    }
    return DetectorEngine.instance;
  }

  /**
   * Initialize or retrieve the active ONNX session.
   */
  public async getSession(customModelUrl?: string): Promise<ort.InferenceSession> {
    if (customModelUrl) {
      this.modelUrl = customModelUrl;
    }

    if (this.session) {
      return this.session;
    }

    if (this.isInitializing) {
      while (this.isInitializing) {
        await new Promise((r) => setTimeout(r, 50));
      }
      if (this.session) return this.session;
    }

    this.isInitializing = true;
    try {
      try {
        // Create session with WebAssembly execution provider
        const session = await ort.InferenceSession.create(this.modelUrl, {
          executionProviders: ['wasm'],
          graphOptimizationLevel: 'all',
        });
        this.session = session;
        return session;
      } catch (firstErr) {
        console.warn('Initial multi-thread ONNX session creation failed, retrying with single-thread fallback:', firstErr);
        ort.env.wasm.numThreads = 1;
        const session = await ort.InferenceSession.create(this.modelUrl, {
          executionProviders: ['wasm'],
          graphOptimizationLevel: 'basic',
        });
        this.session = session;
        return session;
      }
    } finally {
      this.isInitializing = false;
    }
  }

  public isReady(): boolean {
    return !!this.session;
  }

  public isInitializingSession(): boolean {
    return this.isInitializing;
  }

  /**
   * Run actual object detection inference on a video element, canvas, or image.
   */
  public async detect(
    source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement,
    config: DetectorConfig = {}
  ): Promise<DetectionResult> {
    if (this.isRunning) {
      throw new Error('Inference already in progress. Frame dropped to prevent buffer backlog.');
    }

    this.isRunning = true;
    const startTotal = performance.now();

    try {
      const confidenceThreshold = config.confidenceThreshold ?? 0.35;
      const iouThreshold = config.iouThreshold ?? 0.45;
      const maxDetections = config.maxDetections ?? 20;

      // 1. Preprocessing & Letterboxing
      const startPrep = performance.now();
      const prepped = ImageLetterboxer.process(source, 640);
      const preprocessTimeMs = Math.round(performance.now() - startPrep);

      // 2. Inference Session
      const session = await this.getSession(config.modelPath);
      const inputTensor = new ort.Tensor('float32', prepped.tensorData, [1, 3, 640, 640]);

      const startInfer = performance.now();
      const outputs = await session.run({ images: inputTensor });
      const inferenceTimeMs = Math.round(performance.now() - startInfer);

      const outputTensor = outputs.output0 || Object.values(outputs)[0];
      if (!outputTensor) {
        throw new Error('Model produced no valid output tensor.');
      }

      // 3. Output Decoding & Non-Maximum Suppression
      const startNms = performance.now();
      const outputData = outputTensor.data as Float32Array; // shape: [1, 84, 8400]
      const numChannels = 84;
      const numAnchors = 8400;

      const candidates: CandidateBox[] = [];

      for (let anchorIdx = 0; anchorIdx < numAnchors; anchorIdx++) {
        // Channel 0: cx, Channel 1: cy, Channel 2: w, Channel 3: h
        const cx = outputData[0 * numAnchors + anchorIdx];
        const cy = outputData[1 * numAnchors + anchorIdx];
        const w = outputData[2 * numAnchors + anchorIdx];
        const h = outputData[3 * numAnchors + anchorIdx];

        // Channels 4..83: Class probabilities
        let maxScore = 0;
        let bestClassId = -1;

        for (let c = 4; c < numChannels; c++) {
          const score = outputData[c * numAnchors + anchorIdx];
          if (score > maxScore) {
            maxScore = score;
            bestClassId = c - 4;
          }
        }

        if (maxScore >= confidenceThreshold && bestClassId >= 0) {
          // Map box from 640x640 letterbox back to original image coordinates
          const x1Letterbox = cx - w / 2;
          const y1Letterbox = cy - h / 2;
          const x2Letterbox = cx + w / 2;
          const y2Letterbox = cy + h / 2;

          const origX1 = Math.max(0, Math.min(prepped.originalWidth, (x1Letterbox - prepped.padX) / prepped.scale));
          const origY1 = Math.max(0, Math.min(prepped.originalHeight, (y1Letterbox - prepped.padY) / prepped.scale));
          const origX2 = Math.max(0, Math.min(prepped.originalWidth, (x2Letterbox - prepped.padX) / prepped.scale));
          const origY2 = Math.max(0, Math.min(prepped.originalHeight, (y2Letterbox - prepped.padY) / prepped.scale));

          const origW = origX2 - origX1;
          const origH = origY2 - origY1;

          if (origW > 4 && origH > 4) {
            candidates.push({
              x: Math.round(origX1),
              y: Math.round(origY1),
              width: Math.round(origW),
              height: Math.round(origH),
              confidence: parseFloat(maxScore.toFixed(3)),
              classId: bestClassId,
            });
          }
        }
      }

      // 4. Apply Non-Maximum Suppression
      const nmsFiltered = applyNMS(candidates, iouThreshold, maxDetections);
      const nmsTimeMs = Math.round(performance.now() - startNms);

      // 5. Structure final detected objects
      const detectedObjects: DetectedObject[] = nmsFiltered.map((cand, idx) => {
        const normX = cand.x / prepped.originalWidth;
        const normY = cand.y / prepped.originalHeight;
        const normW = cand.width / prepped.originalWidth;
        const normH = cand.height / prepped.originalHeight;

        const centerX = normX + normW / 2;
        let zone: SpatialZone = 'center';
        if (centerX < 0.35) zone = 'left';
        else if (centerX > 0.65) zone = 'right';

        // Apparent 2D visual size in image frame (NOT physical distance)
        const areaRatio = normW * normH;
        let apparentSize: 'large' | 'medium' | 'small' = 'medium';
        if (areaRatio > 0.18) apparentSize = 'large';
        else if (areaRatio < 0.04) apparentSize = 'small';

        const label = COCO_CLASSES[cand.classId] || `Object_${cand.classId}`;

        return {
          id: `det_${Date.now()}_${idx}`,
          classId: cand.classId,
          label,
          confidence: cand.confidence,
          bbox: {
            x: cand.x,
            y: cand.y,
            width: cand.width,
            height: cand.height,
          },
          normalizedBbox: {
            x: normX,
            y: normY,
            width: normW,
            height: normH,
          },
          zone,
          apparentSize,
        };
      });

      const totalTimeMs = Math.round(performance.now() - startTotal);

      return {
        objects: detectedObjects,
        inferenceTimeMs,
        preprocessTimeMs,
        nmsTimeMs,
        totalTimeMs,
        imageWidth: prepped.originalWidth,
        imageHeight: prepped.originalHeight,
      };
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Release session and reclaim WebAssembly memory.
   */
  public async terminate(): Promise<void> {
    if (this.session) {
      try {
        await this.session.release();
      } catch {
        // ignore
      }
      this.session = null;
    }
  }
}
