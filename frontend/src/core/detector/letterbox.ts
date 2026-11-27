/**
 * Image preprocessing and letterboxing utility for YOLO ONNX inference.
 */

export interface PreprocessedFrame {
  tensorData: Float32Array;
  targetWidth: number;
  targetHeight: number;
  originalWidth: number;
  originalHeight: number;
  scale: number;
  padX: number;
  padY: number;
}

export class ImageLetterboxer {
  /**
   * Resizes an input image/video frame into a fixed-size square canvas with aspect-preserving padding,
   * then extracts planar RGB float32 values [1, 3, targetSize, targetSize].
   */
  public static process(
    source: HTMLVideoElement | HTMLCanvasElement | HTMLImageElement,
    targetSize = 640
  ): PreprocessedFrame {
    const origWidth =
      source instanceof HTMLVideoElement ? source.videoWidth : source.width;
    const origHeight =
      source instanceof HTMLVideoElement ? source.videoHeight : source.height;

    if (!origWidth || !origHeight) {
      throw new Error('Invalid source dimensions for object detection.');
    }

    const scale = Math.min(targetSize / origWidth, targetSize / origHeight);
    const scaledWidth = Math.round(origWidth * scale);
    const scaledHeight = Math.round(origHeight * scale);

    const padX = Math.floor((targetSize - scaledWidth) / 2);
    const padY = Math.floor((targetSize - scaledHeight) / 2);

    const offscreen = document.createElement('canvas');
    offscreen.width = targetSize;
    offscreen.height = targetSize;
    const ctx = offscreen.getContext('2d', { willReadFrequently: true });

    if (!ctx) {
      throw new Error('Failed to create offscreen canvas context.');
    }

    // Fill letterbox border with neutral padding (114, 114, 114)
    ctx.fillStyle = 'rgb(114, 114, 114)';
    ctx.fillRect(0, 0, targetSize, targetSize);

    // Draw scaled source in center
    ctx.drawImage(source, padX, padY, scaledWidth, scaledHeight);

    const imgData = ctx.getImageData(0, 0, targetSize, targetSize);
    const rgba = imgData.data;

    // Convert RGBA interleaved Uint8 to Planar RGB Float32: [3, targetSize, targetSize]
    const pixelCount = targetSize * targetSize;
    const planarData = new Float32Array(3 * pixelCount);

    const rOffset = 0;
    const gOffset = pixelCount;
    const bOffset = 2 * pixelCount;

    for (let i = 0; i < pixelCount; i++) {
      const srcIdx = i * 4;
      planarData[rOffset + i] = rgba[srcIdx] / 255.0;
      planarData[gOffset + i] = rgba[srcIdx + 1] / 255.0;
      planarData[bOffset + i] = rgba[srcIdx + 2] / 255.0;
    }

    return {
      tensorData: planarData,
      targetWidth: targetSize,
      targetHeight: targetSize,
      originalWidth: origWidth,
      originalHeight: origHeight,
      scale,
      padX,
      padY,
    };
  }
}
