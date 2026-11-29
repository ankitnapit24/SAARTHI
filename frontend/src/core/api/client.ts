/**
 * Centralized API client for communicating with the SAARTHI FastAPI backend.
 */

export interface APIErrorDetail {
  code: string;
  message: string;
  details?: unknown;
}

export interface APIResponse<T> {
  success: boolean;
  data: T | null;
  error: APIErrorDetail | null;
  timestamp: string;
}

export interface DatabaseHealth {
  status: string;
  engine: string;
}

export interface HealthStatusData {
  status: string;
  version: string;
  environment: string;
  database: DatabaseHealth;
  modules_registered: string[];
}

export interface SceneDescriptionData {
  description: string;
  language: string;
  confidence?: number | null;
  scene_type: 'indoor' | 'outdoor' | 'ambiguous';
  objects_detected: string[];
  people_count?: number | null;
  lighting_condition?: string;
  engine: string;
  provider: 'blip' | 'heuristic' | 'gemini' | 'huggingface' | string;
  is_neural: boolean;
  model_name: string;
  fallback_reason?: string | null;
  processing_time_ms: number;
  disclaimer: string;
}

export interface VQAData {
  answer: string;
  original_question: string;
  language: string;
  provider: 'blip-vqa' | 'heuristic' | 'guardrail' | 'gemini' | 'huggingface' | string;
  model_name: string;
  is_neural: boolean;
  confidence?: number | null;
  processing_time_ms: number;
  disclaimer: string;
  fallback_reason?: string | null;
  guardrail_triggered?: string | null;
}

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').trim();
const API_BASE_URL = rawBaseUrl.endsWith('/') ? rawBaseUrl.slice(0, -1) : rawBaseUrl;

export class APIClient {
  private static baseUrl = API_BASE_URL;

  private static async request<T>(endpoint: string, options: RequestInit = {}): Promise<APIResponse<T>> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

    const defaultHeaders: HeadersInit = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...defaultHeaders,
          ...options.headers,
        },
      });

      const json: APIResponse<T> = await response.json();

      if (!response.ok && json.success) {
        return {
          success: false,
          data: null,
          error: {
            code: `HTTP_${response.status}`,
            message: response.statusText || 'Request failed',
          },
          timestamp: new Date().toISOString(),
        };
      }

      return json;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown network error';
      return {
        success: false,
        data: null,
        error: {
          code: 'NETWORK_ERROR',
          message: `Unable to connect to SAARTHI backend at ${url}. ${errorMessage}`,
        },
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Check system and database health status.
   */
  public static async getHealth(): Promise<APIResponse<HealthStatusData>> {
    return this.request<HealthStatusData>('/health');
  }

  /**
   * Request grounded scene description from the backend AI service (Phase 3).
   * Captured frame or uploaded file is transmitted in-memory and never stored on disk.
   */
  public static async describeScene(
    file: Blob | File,
    language: 'en' | 'hi' | 'hinglish' | string = 'en',
    detailLevel: 'brief' | 'standard' = 'standard'
  ): Promise<APIResponse<SceneDescriptionData>> {
    const url = `${this.baseUrl}/see/describe-scene`;
    const formData = new FormData();
    const filename = file instanceof File ? file.name : 'camera_frame.jpg';
    formData.append('file', file, filename);
    formData.append('language', language);
    formData.append('detail_level', detailLevel);

    try {
      const response = await fetch(url, {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      });

      const json: APIResponse<SceneDescriptionData> = await response.json();
      if (!response.ok && json.success) {
        return {
          success: false,
          data: null,
          error: {
            code: `HTTP_${response.status}`,
            message: response.statusText || 'Scene description failed',
          },
          timestamp: new Date().toISOString(),
        };
      }

      return json;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown network error';
      return {
        success: false,
        data: null,
        error: {
          code: 'NETWORK_ERROR',
          message: `Unable to connect to SAARTHI Scene Description service at ${url}. ${errorMessage}`,
        },
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Submit an image and question to the VQA service (Phase 4).
   * Transmitted strictly in-memory and never stored on disk.
   */
  public static async answerQuestion(
    imageBlob: Blob,
    question: string,
    language: 'en' | 'hi' | 'hinglish' | string = 'en'
  ): Promise<APIResponse<VQAData>> {
    const url = `${this.baseUrl}/see/answer-question`;
    const formData = new FormData();
    formData.append('file', imageBlob, 'capture.jpg');
    formData.append('question', question);
    formData.append('language', language);

    try {
      const response = await fetch(url, {
        method: 'POST',
        body: formData,
        headers: {
          Accept: 'application/json',
        },
      });

      const json: APIResponse<VQAData> = await response.json();
      if (!response.ok && json.success) {
        return {
          success: false,
          data: null,
          error: {
            code: `HTTP_${response.status}`,
            message: response.statusText || 'VQA processing failed',
          },
          timestamp: new Date().toISOString(),
        };
      }

      return json;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown network error';
      return {
        success: false,
        data: null,
        error: {
          code: 'NETWORK_ERROR',
          message: `Unable to connect to SAARTHI VQA service at ${url}. ${errorMessage}`,
        },
        timestamp: new Date().toISOString(),
      };
    }
  }
}
