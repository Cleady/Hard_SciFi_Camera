/**
 * Kinematic Calculations & Geometry Utilities
 * Hand skeletal angles, pinch distances, gesture classification,
 * physical right-hand detection, and 3D head pose Euler angles.
 */

export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

// 21-point hand skeletal connections
export const HAND_CONNECTIONS: [number, number][] = [
  // Wrist to base joints
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4], // Thumb
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8], // Index
  [5, 9], // Palm knuckle connection
  [9, 10],
  [10, 11],
  [11, 12], // Middle
  [9, 13], // Palm knuckle connection
  [13, 14],
  [14, 15],
  [15, 16], // Ring
  [13, 17], // Palm knuckle connection
  [17, 18],
  [18, 19],
  [19, 20], // Pinky
  [0, 17] // Palm base outer edge
];

export const FINGERTIP_INDICES = [
  { index: 4, name: 'THM' },
  { index: 8, name: 'IDX' },
  { index: 12, name: 'MID' },
  { index: 16, name: 'RNG' },
  { index: 20, name: 'PNK' }
];

/**
 * 3D Euclidean distance between two landmarks
 */
export function euclideanDistance3D(
  a: NormalizedLandmark,
  b: NormalizedLandmark
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = (a.z || 0) - (b.z || 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * 2D Euclidean distance in screen pixels
 */
export function euclideanDistance2D(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Calculates Index Finger Flexion Angle in degrees (0 = straight, ~160 = fully clenched)
 */
export function calculateFingerFlexionAngle(
  mcp: NormalizedLandmark,
  pip: NormalizedLandmark,
  tip: NormalizedLandmark
): number {
  // Vector v1: MCP -> PIP
  const v1 = {
    x: pip.x - mcp.x,
    y: pip.y - mcp.y,
    z: (pip.z || 0) - (mcp.z || 0)
  };

  // Vector v2: PIP -> TIP
  const v2 = {
    x: tip.x - pip.x,
    y: tip.y - pip.y,
    z: (tip.z || 0) - (pip.z || 0)
  };

  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);

  if (mag1 === 0 || mag2 === 0) return 0;

  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const cosTheta = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return Math.round((Math.acos(cosTheta) * 180) / Math.PI);
}

/**
 * Evaluates detailed finger curl states, fist, and open palm state
 */
export function evaluateHandPoses(landmarks: NormalizedLandmark[]): {
  isFist: boolean;
  isOpenPalm: boolean;
  palmCenter: { x: number; y: number; z: number };
  palmScale: number;
} {
  const wrist = landmarks[0];
  const middleMcp = landmarks[9];

  // Palm center: midpoint between wrist (0) and middle MCP (9)
  const palmCenter = {
    x: (wrist.x + middleMcp.x) / 2,
    y: (wrist.y + middleMcp.y) / 2,
    z: ((wrist.z || 0) + (middleMcp.z || 0)) / 2
  };

  const palmScale = euclideanDistance3D(wrist, middleMcp) || 0.1;

  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];

  const indexPip = landmarks[6];
  const middlePip = landmarks[10];
  const ringPip = landmarks[14];
  const pinkyPip = landmarks[18];

  // A finger is extended if distance from tip to wrist is significantly greater than PIP to wrist
  const isExtended = (tip: NormalizedLandmark, pip: NormalizedLandmark) =>
    euclideanDistance3D(tip, wrist) > euclideanDistance3D(pip, wrist) * 1.15;

  const idxExt = isExtended(indexTip, indexPip);
  const midExt = isExtended(middleTip, middlePip);
  const rngExt = isExtended(ringTip, ringPip);
  const pnkExt = isExtended(pinkyTip, pinkyPip);

  // A finger is curled if its tip is close to palm center
  const isCurled = (tip: NormalizedLandmark) =>
    euclideanDistance3D(tip, palmCenter) < palmScale * 1.1;

  const thumbCurled = euclideanDistance3D(thumbTip, palmCenter) < palmScale * 1.35;
  const idxCurled = isCurled(indexTip);
  const midCurled = isCurled(middleTip);
  const rngCurled = isCurled(ringTip);
  const pnkCurled = isCurled(pinkyTip);

  // Fist: all fingers curled inward
  const isFist = (idxCurled && midCurled && rngCurled && pnkCurled) ||
                 (!idxExt && !midExt && !rngExt && !pnkExt && thumbCurled);

  // Open palm: all 4 fingers extended + thumb extended away from palm center
  const thumbExt = euclideanDistance3D(thumbTip, palmCenter) > palmScale * 1.25;
  const isOpenPalm = idxExt && midExt && rngExt && pnkExt && thumbExt;

  return {
    isFist,
    isOpenPalm,
    palmCenter,
    palmScale
  };
}

/**
 * Classifies gesture state based on hand landmarks
 */
export function classifyHandGesture(
  landmarks: NormalizedLandmark[],
  pinchDistNormalized: number
): 'IDLE' | 'PINCH LOCK' | 'POINT' | 'OPEN PALM' | 'FIST' | 'PEACE' {
  if (pinchDistNormalized < 0.055) {
    return 'PINCH LOCK';
  }

  const { isFist, isOpenPalm } = evaluateHandPoses(landmarks);

  if (isFist) return 'FIST';
  if (isOpenPalm) return 'OPEN PALM';

  const wrist = landmarks[0];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];

  const indexPip = landmarks[6];
  const middlePip = landmarks[10];
  const ringPip = landmarks[14];
  const pinkyPip = landmarks[18];

  const isExtended = (tip: NormalizedLandmark, pip: NormalizedLandmark) =>
    euclideanDistance3D(tip, wrist) > euclideanDistance3D(pip, wrist) * 1.15;

  const idxExt = isExtended(indexTip, indexPip);
  const midExt = isExtended(middleTip, middlePip);
  const rngExt = isExtended(ringTip, ringPip);
  const pnkExt = isExtended(pinkyTip, pinkyPip);

  if (idxExt && !midExt && !rngExt && !pnkExt) {
    return 'POINT';
  }

  if (idxExt && midExt && !rngExt && !pnkExt) {
    return 'PEACE';
  }

  return 'IDLE';
}

/**
 * Computes Head Pose Euler Angles (Pitch, Yaw, Roll) in degrees
 * Using facial transformation matrix or 3D facial landmarks geometry.
 */
export function computeHeadPose(
  landmarks: NormalizedLandmark[],
  transformMatrix?: Float32Array | number[]
): { pitch: number; yaw: number; roll: number } {
  // If MediaPipe provides transformation matrix [16 floats], extract Euler angles from rotation matrix
  if (transformMatrix && transformMatrix.length >= 16) {
    const r00 = transformMatrix[0];
    const r01 = transformMatrix[1];
    const r02 = transformMatrix[2];
    const r12 = transformMatrix[6];
    const r22 = transformMatrix[10];

    const pitch = Math.atan2(-r12, r22) * (180 / Math.PI);
    const yaw = Math.asin(Math.max(-1, Math.min(1, r02))) * (180 / Math.PI);
    const roll = Math.atan2(-r01, r00) * (180 / Math.PI);

    return {
      pitch: Math.round(pitch * 10) / 10,
      yaw: Math.round(yaw * 10) / 10,
      roll: Math.round(roll * 10) / 10
    };
  }

  // Geometric fallback using key 3D landmarks
  if (landmarks.length < 468) {
    return { pitch: 0, yaw: 0, roll: 0 };
  }

  const nose = landmarks[1];
  const chin = landmarks[152];
  const leftEar = landmarks[234];
  const rightEar = landmarks[454];
  const leftEye = landmarks[33];
  const rightEye = landmarks[263];

  // Roll: Eye line inclination
  const dX = rightEye.x - leftEye.x;
  const dY = rightEye.y - leftEye.y;
  const roll = Math.atan2(dY, dX) * (180 / Math.PI);

  // Yaw: Horizontal displacement of nose relative to ears midpoint
  const midEarX = (leftEar.x + rightEar.x) / 2;
  const earSpan = Math.abs(rightEar.x - leftEar.x) || 0.1;
  const yawRatio = (nose.x - midEarX) / (earSpan * 0.5);
  const yaw = Math.max(-85, Math.min(85, yawRatio * 55));

  // Pitch: Vertical position of nose between eyes and chin
  const midEyeY = (leftEye.y + rightEye.y) / 2;
  const faceHeight = Math.abs(chin.y - midEyeY) || 0.1;
  const noseRelativeY = (nose.y - midEyeY) / faceHeight;
  const pitchRatio = (noseRelativeY - 0.42) / 0.3;
  const pitch = Math.max(-60, Math.min(60, pitchRatio * 50));

  return {
    pitch: Math.round(pitch * 10) / 10,
    yaw: Math.round(yaw * 10) / 10,
    roll: Math.round(roll * 10) / 10
  };
}
