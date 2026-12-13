/**
 * MediaPipe Vision Tasks Manager
 * Initializes and manages HandLandmarker and FaceLandmarker with GPU delegate
 * and graceful fallback to CPU.
 */

import {
  FilesetResolver,
  HandLandmarker,
  FaceLandmarker,
  type HandLandmarkerResult,
  type FaceLandmarkerResult
} from '@mediapipe/tasks-vision';

export interface VisionInitProgress {
  step: number;
  totalSteps: number;
  message: string;
}

export type ProgressCallback = (progress: VisionInitProgress) => void;

class VisionService {
  private handLandmarker: HandLandmarker | null = null;
  private faceLandmarker: FaceLandmarker | null = null;
  private isInitializing: boolean = false;
  private isReady: boolean = false;
  private lastTimestamp: number = 0;
  private backend: 'GPU' | 'CPU' = 'GPU';

  public async initialize(onProgress?: ProgressCallback): Promise<void> {
    if (this.isReady) return;
    if (this.isInitializing) return;

    this.isInitializing = true;
    const totalSteps = 4;

    try {
      // Step 1: Resolve WASM Fileset
      onProgress?.({
        step: 1,
        totalSteps,
        message: 'ALLOCATING WASM RUNTIME FILES...'
      });

      // Resolve WASM Fileset (CDN primary for fast cached loading, with local ./wasm fallback)
      let vision;
      try {
        vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm'
        );
      } catch (e) {
        console.warn('CDN WASM fileset failed, trying local fallback...', e);
        try {
          vision = await FilesetResolver.forVisionTasks('./wasm');
        } catch {
          vision = await FilesetResolver.forVisionTasks('/wasm');
        }
      }

      // Step 2: Initialize HandLandmarker
      onProgress?.({
        step: 2,
        totalSteps,
        message: 'COMPILING KINEMATIC TENSOR [HAND_LANDMARKER]...'
      });

      const handModelUrl =
        'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

      try {
        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: handModelUrl,
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.45,
          minHandPresenceConfidence: 0.45,
          minTrackingConfidence: 0.45
        });
        this.backend = 'GPU';
      } catch (gpuErr) {
        console.warn('GPU HandLandmarker initialization failed, falling back to CPU:', gpuErr);
        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: handModelUrl,
            delegate: 'CPU'
          },
          runningMode: 'VIDEO',
          numHands: 2
        });
        this.backend = 'CPU';
      }

      // Step 3: Initialize FaceLandmarker
      onProgress?.({
        step: 3,
        totalSteps,
        message: 'COMPILING TOPOLOGY TENSOR [FACE_LANDMARKER]...'
      });

      const faceModelUrl =
        'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

      try {
        this.faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: faceModelUrl,
            delegate: this.backend
          },
          runningMode: 'VIDEO',
          numFaces: 1,
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true,
          minFaceDetectionConfidence: 0.45,
          minFacePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45
        });
      } catch (faceErr) {
        console.warn('FaceLandmarker GPU init failed, trying CPU...', faceErr);
        this.faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: faceModelUrl,
            delegate: 'CPU'
          },
          runningMode: 'VIDEO',
          numFaces: 1,
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: true
        });
        this.backend = 'CPU';
      }

      // Step 4: Finalize
      onProgress?.({
        step: 4,
        totalSteps,
        message: 'NEURAL CORES ONLINE. ENGAGING SENSORS.'
      });

      this.isReady = true;
    } catch (err) {
      console.error('Failed to initialize VisionService:', err);
      throw err;
    } finally {
      this.isInitializing = false;
    }
  }

  public detect(
    video: HTMLVideoElement,
    detectHands: boolean = true,
    detectFace: boolean = true
  ): {
    handResults: HandLandmarkerResult | null;
    faceResults: FaceLandmarkerResult | null;
    inferenceDurationMs: number;
  } {
    if (!this.isReady || !video || video.readyState < 2 || video.videoWidth === 0) {
      return { handResults: null, faceResults: null, inferenceDurationMs: 0 };
    }

    // MediaPipe VIDEO mode requires monotonically increasing timestamps
    let now = performance.now();
    if (now <= this.lastTimestamp) {
      now = this.lastTimestamp + 1;
    }
    this.lastTimestamp = now;

    const startTime = performance.now();
    let handResults: HandLandmarkerResult | null = null;
    let faceResults: FaceLandmarkerResult | null = null;

    try {
      if (detectHands && this.handLandmarker) {
        handResults = this.handLandmarker.detectForVideo(video, now);
      }
    } catch (e) {
      console.warn('HandLandmarker inference warning:', e);
    }

    try {
      if (detectFace && this.faceLandmarker) {
        faceResults = this.faceLandmarker.detectForVideo(video, now);
      }
    } catch (e) {
      console.warn('FaceLandmarker inference warning:', e);
    }

    const inferenceDurationMs = Math.round((performance.now() - startTime) * 10) / 10;

    return {
      handResults,
      faceResults,
      inferenceDurationMs
    };
  }

  public getBackend(): 'GPU' | 'CPU' {
    return this.backend;
  }

  public isLoaded(): boolean {
    return this.isReady;
  }
}

export const visionService = new VisionService();
