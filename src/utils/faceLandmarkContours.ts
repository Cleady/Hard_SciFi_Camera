/**
 * Tactical Face Landmark Contours & Structural Topology Indices
 * Curated from MediaPipe Face Mesh (468 landmarks + 10 iris landmarks)
 * Provides crisp aerospace avionics wireframes instead of cluttered spiderwebs.
 */

// Outer Jawline & Chin
export const JAWLINE_CONTOUR = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21,
  54, 103, 67, 109, 10
];

// Forehead & Brow Ridges
export const BROW_LEFT = [70, 63, 105, 66, 107];
export const BROW_RIGHT = [336, 296, 334, 293, 300];

// Eye Contours
export const EYE_LEFT = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246, 33];
export const EYE_RIGHT = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398, 362];

// Irises (MediaPipe 468-472 left iris, 473-477 right iris)
export const IRIS_LEFT_CENTER = 468;
export const IRIS_LEFT_RING = [469, 470, 471, 472];

export const IRIS_RIGHT_CENTER = 473;
export const IRIS_RIGHT_RING = [474, 475, 476, 477];

// Nose Bridge, Crest & Base
export const NOSE_BRIDGE = [168, 6, 197, 195, 5, 4, 1, 19, 94, 2];
export const NOSE_BASE = [98, 97, 2, 326, 327];
export const NOSE_HORIZONTAL = [129, 98, 2, 327, 358];

// Zygomatic Cheek Arcs
export const CHEEKBONE_LEFT = [116, 117, 118, 119, 120, 121];
export const CHEEKBONE_RIGHT = [345, 346, 347, 348, 349, 350];

// Lips: Outer & Inner
export const LIPS_OUTER = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84,
  181, 91, 146, 61
];
export const LIPS_INNER = [
  78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87,
  178, 88, 95, 78
];

// Curated 3D Low-Density Tactical Wireframe Tessellation Triangles
// Gives high-tech aerospace depth without blinding dense clutter
export const TACTICAL_FACETS: [number, number, number][] = [
  // Forehead biometric triangles
  [10, 109, 67],
  [10, 67, 103],
  [10, 103, 338],
  [338, 103, 297],
  [338, 297, 332],
  [67, 109, 69],
  [109, 10, 151],
  [151, 10, 338],
  [151, 338, 9],
  [9, 10, 151],
  [9, 151, 8],
  [8, 151, 107],
  [107, 151, 9],
  [9, 107, 66],
  [9, 66, 105],
  [9, 105, 63],
  [9, 63, 70],
  [9, 70, 168],
  [168, 70, 8],
  [168, 8, 336],
  [336, 8, 9],
  [9, 336, 296],
  [9, 296, 334],
  [9, 334, 293],
  [9, 293, 300],
  [300, 293, 168],

  // Cheek & temple structural triangles
  [116, 117, 123],
  [123, 117, 118],
  [118, 119, 100],
  [100, 119, 120],
  [345, 346, 352],
  [352, 346, 347],
  [347, 348, 329],
  [329, 348, 349],

  // Chin & Jaw triangulation
  [152, 148, 176],
  [152, 176, 377],
  [377, 400, 152],
  [148, 149, 150],
  [377, 378, 379]
];

// Key 3D pose landmarks
export const POSE_LANDMARK_INDICES = {
  NOSE_TIP: 1,
  CHIN: 152,
  LEFT_EYE_CORNER: 33,
  RIGHT_EYE_CORNER: 263,
  LEFT_MOUTH_CORNER: 61,
  RIGHT_MOUTH_CORNER: 291,
  LEFT_EAR_TEMPLE: 234,
  RIGHT_EAR_TEMPLE: 454
};
