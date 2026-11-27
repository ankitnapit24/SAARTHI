/**
 * OCREngine: Centralized service managing Tesseract.js WebAssembly workers.
 * Provides lazy loading, worker reuse, progress tracking, and bilingual Hindi/English recognition.
 */

import { createWorker, Worker } from 'tesseract.js';
import { OCRLanguage, OCRProgress, OCRResult, ImagePreprocessOptions, OCRLine, OCRWord } from './types';
import { ImagePreprocessor } from './imagePreprocessor';

export class OCREngine {
  private static instance: OCREngine;
  private worker: Worker | null = null;
  private currentLanguage: OCRLanguage | null = null;
  private isInitializing = false;
  private isRecognizing = false;

  private constructor() {}

  public static getInstance(): OCREngine {
    if (!OCREngine.instance) {
      OCREngine.instance = new OCREngine();
    }
    return OCREngine.instance;
  }

  /**
   * Initialize or retrieve an active Tesseract Worker for the requested language.
   */
  public async getWorker(
    language: OCRLanguage = 'eng',
    onProgress?: (progress: OCRProgress) => void
  ): Promise<Worker> {
    if (this.worker && this.currentLanguage === language) {
      return this.worker;
    }

    if (this.isInitializing) {
      // Wait for ongoing initialization to complete
      while (this.isInitializing) {
        await new Promise((r) => setTimeout(r, 50));
      }
      if (this.worker && this.currentLanguage === language) {
        return this.worker;
      }
    }

    this.isInitializing = true;

    try {
      if (this.worker) {
        await this.worker.terminate();
        this.worker = null;
      }

      onProgress?.({ status: `Loading OCR language models (${language})...`, progress: 0.1 });

      const worker = await createWorker(language, 1, {
        logger: (m) => {
          if (m && typeof m.progress === 'number') {
            onProgress?.({
              status: m.status || 'Processing image...',
              progress: Math.min(1, Math.max(0, m.progress)),
            });
          }
        },
      });

      this.worker = worker;
      this.currentLanguage = language;
      return worker;
    } finally {
      this.isInitializing = false;
    }
  }

  /**
   * Perform actual OCR inference on an image source.
   */
  public async recognize(
    source: HTMLImageElement | HTMLCanvasElement | Blob,
    language: OCRLanguage = 'eng',
    preprocess = true,
    preprocessOptions?: ImagePreprocessOptions,
    onProgress?: (progress: OCRProgress) => void
  ): Promise<OCRResult> {
    if (this.isRecognizing) {
      throw new Error('An OCR process is already in progress. Please wait for it to complete.');
    }

    this.isRecognizing = true;
    const startTime = performance.now();

    try {
      let imageToProcess: HTMLCanvasElement | Blob | HTMLImageElement = source;

      if (preprocess) {
        onProgress?.({ status: 'Enhancing contrast and preprocessing...', progress: 0.05 });
        const { canvas } = await ImagePreprocessor.process(source, preprocessOptions);
        imageToProcess = canvas;
      }

      const worker = await this.getWorker(language, onProgress);

      onProgress?.({ status: 'Running character recognition...', progress: 0.2 });
      const result = await worker.recognize(imageToProcess);
      const data = result.data;

      const lines: OCRLine[] = [];
      const words: OCRWord[] = [];

      if (data.blocks) {
        for (const block of data.blocks) {
          if (block.paragraphs) {
            for (const paragraph of block.paragraphs) {
              if (paragraph.lines) {
                for (const line of paragraph.lines) {
                  const lineWords: OCRWord[] = [];
                  if (line.words) {
                    for (const word of line.words) {
                      const wObj = {
                        text: word.text.trim(),
                        confidence: word.confidence,
                        bbox: word.bbox,
                      };
                      lineWords.push(wObj);
                      words.push(wObj);
                    }
                  }
                  lines.push({
                    text: line.text.trim(),
                    confidence: line.confidence,
                    bbox: line.bbox,
                    words: lineWords,
                  });
                }
              }
            }
          }
        }
      }

      const processingTimeMs = Math.round(performance.now() - startTime);

      return {
        text: data.text.trim(),
        confidence: Math.round(data.confidence || 0),
        lines,
        words,
        language,
        processingTimeMs,
        preprocessed: preprocess,
      };
    } finally {
      this.isRecognizing = false;
    }
  }

  /**
   * Terminate worker to release WebAssembly memory when leaving the module.
   */
  public async terminate(): Promise<void> {
    if (this.worker) {
      try {
        await this.worker.terminate();
      } catch {
        // ignore
      }
      this.worker = null;
      this.currentLanguage = null;
    }
  }
}
