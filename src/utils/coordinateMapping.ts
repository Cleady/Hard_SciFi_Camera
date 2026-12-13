/**
 * Coordinate Mapping Utilities
 * Handles object-fit: cover scaling, aspect ratio preservation, letterboxing,
 * and horizontal camera mirroring so HUD overlays lock pixel-perfectly to video.
 */

export interface ScreenTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  renderedWidth: number;
  renderedHeight: number;
  canvasWidth: number;
  canvasHeight: number;
}

export function computeCoverTransform(
  videoWidth: number,
  videoHeight: number,
  canvasWidth: number,
  canvasHeight: number
): ScreenTransform {
  if (videoWidth <= 0 || videoHeight <= 0 || canvasWidth <= 0 || canvasHeight <= 0) {
    return {
      scale: 1,
      offsetX: 0,
      offsetY: 0,
      renderedWidth: canvasWidth,
      renderedHeight: canvasHeight,
      canvasWidth,
      canvasHeight
    };
  }

  const scale = Math.max(canvasWidth / videoWidth, canvasHeight / videoHeight);
  const renderedWidth = videoWidth * scale;
  const renderedHeight = videoHeight * scale;
  const offsetX = (canvasWidth - renderedWidth) / 2;
  const offsetY = (canvasHeight - renderedHeight) / 2;

  return {
    scale,
    offsetX,
    offsetY,
    renderedWidth,
    renderedHeight,
    canvasWidth,
    canvasHeight
  };
}

/**
 * Maps a normalized MediaPipe landmark coordinate (0..1) to pixel coordinates
 * in screen canvas space, taking horizontal mirroring into account.
 */
export function mapNormalizedToScreen(
  normX: number,
  normY: number,
  transform: ScreenTransform,
  mirrored: boolean = true
): { x: number; y: number } {
  const adjustedX = mirrored ? 1.0 - normX : normX;
  return {
    x: transform.offsetX + adjustedX * transform.renderedWidth,
    y: transform.offsetY + normY * transform.renderedHeight
  };
}
