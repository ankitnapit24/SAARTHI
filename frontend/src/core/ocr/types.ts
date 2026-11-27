/**
 * Type definitions for OCR processing in SAARTHI SEE Module.
 */

export type OCRLanguage = 'eng' | 'hin' | 'eng+hin';

export interface BoundingBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface OCRWord {
  text: string;
  confidence: number;
  bbox?: BoundingBox;
}

export interface OCRLine {
  text: string;
  confidence: number;
  bbox?: BoundingBox;
  words?: OCRWord[];
}

export interface OCRResult {
  text: string;
  confidence: number;
  lines: OCRLine[];
  words: OCRWord[];
  language: OCRLanguage;
  processingTimeMs: number;
  preprocessed: boolean;
}

export interface OCRProgress {
  status: string;
  progress: number; // 0 to 1
}

export interface ImagePreprocessOptions {
  grayscale?: boolean;
  contrast?: number; // 1.0 = normal, 1.3 = enhanced
  binarize?: boolean; // Otsu or adaptive threshold
  maxDimension?: number; // e.g. 1800
}
