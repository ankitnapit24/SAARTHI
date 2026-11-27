/**
 * Image Preprocessor for OCR enhancement.
 * Evaluates contrast, grayscale, and binarization to maximize character recognition accuracy.
 */

import { ImagePreprocessOptions } from './types';

export class ImagePreprocessor {
  /**
   * Preprocess an image element or blob on an offscreen canvas.
   */
  public static async process(
    source: HTMLImageElement | HTMLCanvasElement | Blob,
    options: ImagePreprocessOptions = { grayscale: true, contrast: 1.25, binarize: false, maxDimension: 1800 }
  ): Promise<{ canvas: HTMLCanvasElement; dataUrl: string }> {
    let img: HTMLImageElement | HTMLCanvasElement;

    if (source instanceof Blob) {
      img = await this.loadImageFromBlob(source);
    } else {
      img = source;
    }

    const { width, height } = this.calculateDimensions(
      img.width,
      img.height,
      options.maxDimension || 1800
    );

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (!ctx) {
      throw new Error('Failed to acquire 2D canvas rendering context for preprocessing.');
    }

    // Draw base resized image
    ctx.drawImage(img, 0, 0, width, height);

    if (options.grayscale || options.contrast || options.binarize) {
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      // 1. Grayscale & Contrast enhancement
      const contrastFactor = options.contrast !== undefined ? options.contrast : 1.25;

      for (let i = 0; i < data.length; i += 4) {
        // Luminance calculation (rec601 luma)
        let gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];

        // Contrast adjustment
        if (contrastFactor !== 1.0) {
          gray = (gray - 128) * contrastFactor + 128;
          gray = Math.max(0, Math.min(255, gray));
        }

        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
      }

      // 2. Binarization (Otsu's Global Thresholding) if requested
      if (options.binarize) {
        const threshold = this.calculateOtsuThreshold(data);
        for (let i = 0; i < data.length; i += 4) {
          const val = data[i] >= threshold ? 255 : 0;
          data[i] = val;
          data[i + 1] = val;
          data[i + 2] = val;
        }
      }

      ctx.putImageData(imageData, 0, 0);
    }

    return {
      canvas,
      dataUrl: canvas.toDataURL('image/jpeg', 0.92),
    };
  }

  /**
   * Calculate Otsu's optimal threshold for binarization.
   */
  private static calculateOtsuThreshold(data: Uint8ClampedArray): number {
    const histogram = new Array(256).fill(0);
    const totalPixels = data.length / 4;

    for (let i = 0; i < data.length; i += 4) {
      histogram[data[i]]++;
    }

    let sum = 0;
    for (let i = 0; i < 256; i++) {
      sum += i * histogram[i];
    }

    let sumB = 0;
    let wB = 0;
    let wF = 0;
    let maxVariance = 0;
    let threshold = 128;

    for (let t = 0; t < 256; t++) {
      wB += histogram[t];
      if (wB === 0) continue;
      wF = totalPixels - wB;
      if (wF === 0) break;

      sumB += t * histogram[t];
      const mB = sumB / wB;
      const mF = (sum - sumB) / wF;

      const variance = wB * wF * (mB - mF) * (mB - mF);
      if (variance > maxVariance) {
        maxVariance = variance;
        threshold = t;
      }
    }

    return threshold;
  }

  private static calculateDimensions(
    originalWidth: number,
    originalHeight: number,
    maxDimension: number
  ): { width: number; height: number } {
    if (originalWidth <= maxDimension && originalHeight <= maxDimension) {
      return { width: originalWidth, height: originalHeight };
    }

    if (originalWidth > originalHeight) {
      return {
        width: maxDimension,
        height: Math.round((originalHeight * maxDimension) / originalWidth),
      };
    } else {
      return {
        width: Math.round((originalWidth * maxDimension) / originalHeight),
        height: maxDimension,
      };
    }
  }

  private static loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image from captured Blob.'));
      };
      img.src = url;
    });
  }
}
