/**
 * Type definitions for Hard Sci-Fi HUD & Biometric Scanner
 */

export type OpticFilterMode = 'TACTICAL' | 'RAW' | 'NIGHT-VISION' | 'MONOCHROME';

export interface HudLayerConfig {
  handSkeleton: boolean;
  faceTopology: boolean;
  vectorGraph: boolean;
  holoLens: boolean;
  telemetryData: boolean;
  ocularReticles: boolean;
  cornerChrome: boolean;
  boundingBrackets: boolean;
  audioEnabled: boolean;
  filterMode: OpticFilterMode;
}

export interface TerminalLogEntry {
  id: string;
  timestamp: string;
  tag: 'SYS' | 'CV' | 'BIO' | 'TACTICAL' | 'GESTURE' | 'HOLO' | 'WARN' | 'ERR';
  message: string;
}

export interface KinematicMetrics {
  handedness: 'L-HAND' | 'R-HAND';
  confidence: number;
  wristPos: { x: number; y: number; z: number };
  palmCenter: { x: number; y: number; z: number };
  pinchDistancePx: number;
  pinchDistanceMm: number;
  isPinching: boolean;
  indexFlexionDeg: number;
  isFist: boolean;
  isOpenPalm: boolean;
  gesture: 'IDLE' | 'PINCH LOCK' | 'POINT' | 'OPEN PALM' | 'FIST' | 'PEACE';
  boundingBox: { minX: number; minY: number; maxX: number; maxY: number };
}

export interface FaceBiometricMetrics {
  detected: boolean;
  targetId: string;
  headPose: {
    pitch: number; // looking up / down
    yaw: number;   // looking left / right
    roll: number;  // tilting head
  };
  jawAperture: number; // 0 to 100%
  eyeBlinkLeft: number;  // 0 to 100%
  eyeBlinkRight: number; // 0 to 100%
  gazeState: 'CENTER' | 'LEFT' | 'RIGHT' | 'UP' | 'DOWN' | 'BLINK';
  irisLeft: { x: number; y: number } | null;
  irisRight: { x: number; y: number } | null;
  boundingBox: { minX: number; minY: number; maxX: number; maxY: number } | null;
}

export interface SystemPerformance {
  fps: number;
  inferenceLatencyMs: number;
  renderLatencyMs: number;
  neuralBackend: 'GPU' | 'CPU';
  videoResolution: { width: number; height: number };
}
