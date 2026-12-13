import React, { useRef, useEffect } from 'react';
import type { HandLandmarkerResult, FaceLandmarkerResult } from '@mediapipe/tasks-vision';
import type { HudLayerConfig, KinematicMetrics, FaceBiometricMetrics } from '../types/hud';
import { computeCoverTransform, mapNormalizedToScreen, type ScreenTransform } from '../utils/coordinateMapping';
import {
  HAND_CONNECTIONS,
  FINGERTIP_INDICES,
  calculateFingerFlexionAngle,
  classifyHandGesture,
  euclideanDistance2D,
  computeHeadPose,
  evaluateHandPoses
} from '../utils/kinematicMath';
import {
  JAWLINE_CONTOUR,
  BROW_LEFT,
  BROW_RIGHT,
  EYE_LEFT,
  EYE_RIGHT,
  IRIS_LEFT_CENTER,
  IRIS_RIGHT_CENTER,
  NOSE_BRIDGE,
  NOSE_BASE,
  NOSE_HORIZONTAL,
  CHEEKBONE_LEFT,
  CHEEKBONE_RIGHT,
  LIPS_OUTER,
  TACTICAL_FACETS
} from '../utils/faceLandmarkContours';
import { holoLensController } from '../utils/holoLensRenderer';
import { facialVectorGraphRenderer } from '../utils/facialVectorGraph';
import { formatSignedCoord } from '../utils/formatters';

interface HudCanvasProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  handResults: HandLandmarkerResult | null;
  faceResults: FaceLandmarkerResult | null;
  config: HudLayerConfig;
  onUpdateKinematics: (hands: KinematicMetrics[]) => void;
  onUpdateFaceBiometrics: (face: FaceBiometricMetrics) => void;
  onLog: (tag: 'GESTURE' | 'HOLO', msg: string) => void;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

export const HudCanvas: React.FC<HudCanvasProps> = ({
  videoRef,
  handResults,
  faceResults,
  config,
  onUpdateKinematics,
  onUpdateFaceBiometrics,
  onLog,
  canvasRef
}) => {
  const animFrameId = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let reticleAngle = 0;

    const render = () => {
      reticleAngle = (reticleAngle + 0.025) % (Math.PI * 2);

      const video = videoRef.current;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;

      // Handle DPI scaling
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const videoWidth = video?.videoWidth || 1280;
      const videoHeight = video?.videoHeight || 720;
      const transform = computeCoverTransform(videoWidth, videoHeight, width, height);

      // 1. Draw Center Aerospace Crosshair (if telemetry enabled)
      if (config.telemetryData) {
        drawCenterAvionicsCrosshair(ctx, width, height);
      }

      // 2. Draw Facial Biometric Topology & Vector Graph
      if (faceResults && faceResults.faceLandmarks && faceResults.faceLandmarks.length > 0) {
        const landmarks = faceResults.faceLandmarks[0];
        const blendshapes = faceResults.faceBlendshapes?.[0]?.categories || [];
        const matrix = faceResults.facialTransformationMatrixes?.[0]?.data;

        // Extract blendshapes
        const jawOpenCat = blendshapes.find(b => b.categoryName === 'jawOpen');
        const eyeBlinkLeftCat = blendshapes.find(b => b.categoryName === 'eyeBlinkLeft');
        const eyeBlinkRightCat = blendshapes.find(b => b.categoryName === 'eyeBlinkRight');

        const jawAperture = Math.round((jawOpenCat?.score || 0) * 100);
        const eyeBlinkLeft = Math.round((eyeBlinkLeftCat?.score || 0) * 100);
        const eyeBlinkRight = Math.round((eyeBlinkRightCat?.score || 0) * 100);

        const headPose = computeHeadPose(landmarks, matrix);

        // Determine Gaze
        let gazeState: FaceBiometricMetrics['gazeState'] = 'CENTER';
        if (eyeBlinkLeft > 60 && eyeBlinkRight > 60) {
          gazeState = 'BLINK';
        } else if (headPose.yaw > 14) {
          gazeState = 'RIGHT';
        } else if (headPose.yaw < -14) {
          gazeState = 'LEFT';
        } else if (headPose.pitch > 12) {
          gazeState = 'UP';
        } else if (headPose.pitch < -12) {
          gazeState = 'DOWN';
        }

        const leftIrisPt = landmarks[IRIS_LEFT_CENTER]
          ? mapNormalizedToScreen(landmarks[IRIS_LEFT_CENTER].x, landmarks[IRIS_LEFT_CENTER].y, transform, true)
          : null;
        const rightIrisPt = landmarks[IRIS_RIGHT_CENTER]
          ? mapNormalizedToScreen(landmarks[IRIS_RIGHT_CENTER].x, landmarks[IRIS_RIGHT_CENTER].y, transform, true)
          : null;

        // Calculate face bounding box
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (let i = 0; i < landmarks.length; i += 4) {
          const pt = mapNormalizedToScreen(landmarks[i].x, landmarks[i].y, transform, true);
          if (pt.x < minX) minX = pt.x;
          if (pt.x > maxX) maxX = pt.x;
          if (pt.y < minY) minY = pt.y;
          if (pt.y > maxY) maxY = pt.y;
        }

        const faceBox = minX < maxX ? { minX, minY, maxX, maxY } : null;

        onUpdateFaceBiometrics({
          detected: true,
          targetId: 'SUBJECT_BIO_01',
          headPose,
          jawAperture,
          eyeBlinkLeft,
          eyeBlinkRight,
          gazeState,
          irisLeft: leftIrisPt,
          irisRight: rightIrisPt,
          boundingBox: faceBox
        });

        // Layer 1: Tactical Contour Wireframe
        if (config.faceTopology) {
          drawFaceTopology(ctx, landmarks, transform, reticleAngle, headPose, faceBox);
        }

        // Layer 2: Facial Biometric Vector Graph (Geometric Plexus & Traveling Data Pulses)
        if (config.vectorGraph) {
          facialVectorGraphRenderer.render(ctx, landmarks, transform, headPose);
        }
      } else {
        onUpdateFaceBiometrics({
          detected: false,
          targetId: '',
          headPose: { pitch: 0, yaw: 0, roll: 0 },
          jawAperture: 0,
          eyeBlinkLeft: 0,
          eyeBlinkRight: 0,
          gazeState: 'CENTER',
          irisLeft: null,
          irisRight: null,
          boundingBox: null
        });
      }

      // 3. Draw Hand & Skeletal Kinematics
      const activeHandMetrics: KinematicMetrics[] = [];
      if (handResults && handResults.landmarks && handResults.landmarks.length > 0) {
        handResults.landmarks.forEach((handLandmarks, hIdx) => {
          const handednessCategory = handResults.handednesses?.[hIdx]?.[0];
          const rawHandedness = handednessCategory?.categoryName || 'Right';
          const handedness: 'L-HAND' | 'R-HAND' = rawHandedness === 'Left' ? 'R-HAND' : 'L-HAND';
          const confidence = Math.round((handednessCategory?.score || 0.95) * 100);

          // Pinch distance: thumb tip (4) to index tip (8)
          const thumbTip = handLandmarks[4];
          const indexTip = handLandmarks[8];
          const thumbPt = mapNormalizedToScreen(thumbTip.x, thumbTip.y, transform, true);
          const indexPt = mapNormalizedToScreen(indexTip.x, indexTip.y, transform, true);

          const pinchDistancePx = euclideanDistance2D(thumbPt.x, thumbPt.y, indexPt.x, indexPt.y);
          const pinchDistanceMm = Math.round((pinchDistancePx / (transform.scale * 1.5)) * 10) / 10;
          const isPinching = pinchDistancePx < 36;

          // Index Flexion Angle
          const indexFlexionDeg = calculateFingerFlexionAngle(
            handLandmarks[5],
            handLandmarks[6],
            handLandmarks[8]
          );

          // Detailed Pose Evaluation (Fist, Open Palm, Palm Center)
          const { isFist, isOpenPalm, palmCenter } = evaluateHandPoses(handLandmarks);

          // Hand Gesture
          const pinchDistNorm = Math.sqrt(
            Math.pow(thumbTip.x - indexTip.x, 2) + Math.pow(thumbTip.y - indexTip.y, 2)
          );
          const gesture = classifyHandGesture(handLandmarks, pinchDistNorm);

          // Wrist 3D vector
          const wrist = handLandmarks[0];
          const wristPos = {
            x: Math.round(wrist.x * 100) / 100,
            y: Math.round(wrist.y * 100) / 100,
            z: Math.round((wrist.z || 0) * 100) / 100
          };

          // Hand Bounding box
          let bMinX = Infinity, bMaxX = -Infinity, bMinY = Infinity, bMaxY = -Infinity;
          handLandmarks.forEach(lm => {
            const pt = mapNormalizedToScreen(lm.x, lm.y, transform, true);
            if (pt.x < bMinX) bMinX = pt.x;
            if (pt.x > bMaxX) bMaxX = pt.x;
            if (pt.y < bMinY) bMinY = pt.y;
            if (pt.y > bMaxY) bMaxY = pt.y;
          });

          bMinX -= 16;
          bMaxX += 16;
          bMinY -= 16;
          bMaxY += 16;

          const metric: KinematicMetrics = {
            handedness,
            confidence,
            wristPos,
            palmCenter,
            pinchDistancePx,
            pinchDistanceMm,
            isPinching,
            indexFlexionDeg,
            isFist,
            isOpenPalm,
            gesture,
            boundingBox: { minX: bMinX, minY: bMinY, maxX: bMaxX, maxY: bMaxY }
          };
          activeHandMetrics.push(metric);

          if (config.handSkeleton) {
            drawHandSkeleton(
              ctx,
              handLandmarks,
              transform,
              metric,
              hIdx,
              config.telemetryData
            );
          }
        });

        // 4. Update Holographic Optical Lens State Machine & Gesture Trigger
        const rawHandednessArray = handResults.handednesses?.map(hList =>
          hList.map(h => ({ categoryName: h.categoryName, score: h.score }))
        ) || [];

        holoLensController.update(
          handResults.landmarks,
          rawHandednessArray,
          transform,
          onLog
        );
      } else {
        // Hand absent
        holoLensController.update([], [], transform, onLog);
      }

      // 5. Render Holographic Optical Lens with Layered Additive Glow
      if (config.holoLens) {
        holoLensController.render(ctx);
      }

      onUpdateKinematics(activeHandMetrics);

      ctx.restore();
      animFrameId.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameId.current) {
        cancelAnimationFrame(animFrameId.current);
      }
    };
  }, [handResults, faceResults, config, videoRef, onUpdateKinematics, onUpdateFaceBiometrics, onLog]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 10,
        pointerEvents: 'none'
      }}
    />
  );
};

// ==========================================
// RENDER HELPERS
// ==========================================

function drawCenterAvionicsCrosshair(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const cx = width / 2;
  const cy = height / 2;

  ctx.save();
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
  ctx.lineWidth = 1;

  // Center targeting circle
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.stroke();

  // Outer segmented circle
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cross lines with center gap
  ctx.beginPath();
  ctx.moveTo(cx - 90, cy);
  ctx.lineTo(cx - 36, cy);
  ctx.moveTo(cx + 36, cy);
  ctx.lineTo(cx + 90, cy);
  ctx.moveTo(cx, cy - 90);
  ctx.lineTo(cx, cy - 36);
  ctx.moveTo(cx, cy + 36);
  ctx.lineTo(cx, cy + 90);
  ctx.stroke();

  // Micro center pip with glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#00F0FF';
  ctx.shadowColor = '#00F0FF';
  ctx.shadowBlur = 4;
  ctx.fillRect(cx - 1.5, cy - 1.5, 3, 3);
  ctx.restore();

  ctx.restore();
}

function drawFaceTopology(
  ctx: CanvasRenderingContext2D,
  landmarks: { x: number; y: number; z: number }[],
  transform: ScreenTransform,
  angle: number,
  _headPose: { pitch: number; yaw: number; roll: number },
  boundingBox: { minX: number; minY: number; maxX: number; maxY: number } | null
) {
  ctx.save();

  // 1. Draw Low-Density 3D Wireframe Tessellation Facets (Forehead & Cheeks)
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let i = 0; i < TACTICAL_FACETS.length; i++) {
    const [i1, i2, i3] = TACTICAL_FACETS[i];
    if (landmarks[i1] && landmarks[i2] && landmarks[i3]) {
      const p1 = mapNormalizedToScreen(landmarks[i1].x, landmarks[i1].y, transform, true);
      const p2 = mapNormalizedToScreen(landmarks[i2].x, landmarks[i2].y, transform, true);
      const p3 = mapNormalizedToScreen(landmarks[i3].x, landmarks[i3].y, transform, true);

      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
    }
  }
  ctx.stroke();

  // 2. Draw Razor-Sharp Tactical Contours
  const drawContour = (indices: number[], color: string, lineWidth: number = 1.2, closed: boolean = false) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    indices.forEach((idx, i) => {
      if (landmarks[idx]) {
        const pt = mapNormalizedToScreen(landmarks[idx].x, landmarks[idx].y, transform, true);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
    });
    if (closed) ctx.closePath();
    ctx.stroke();
  };

  // Jawline
  drawContour(JAWLINE_CONTOUR, 'rgba(0, 240, 255, 0.75)', 1.4, false);

  // Eyebrows
  drawContour(BROW_LEFT, '#00F0FF', 1.3, false);
  drawContour(BROW_RIGHT, '#00F0FF', 1.3, false);

  // Eyes
  drawContour(EYE_LEFT, 'rgba(0, 240, 255, 0.85)', 1.2, true);
  drawContour(EYE_RIGHT, 'rgba(0, 240, 255, 0.85)', 1.2, true);

  // Nose Bridge & Crest
  drawContour(NOSE_BRIDGE, 'rgba(255, 176, 0, 0.75)', 1.2, false);
  drawContour(NOSE_BASE, 'rgba(255, 176, 0, 0.75)', 1.2, false);
  drawContour(NOSE_HORIZONTAL, 'rgba(255, 176, 0, 0.5)', 1.0, false);

  // Zygomatic Cheek Arcs
  drawContour(CHEEKBONE_LEFT, 'rgba(0, 240, 255, 0.45)', 1.0, false);
  drawContour(CHEEKBONE_RIGHT, 'rgba(0, 240, 255, 0.45)', 1.0, false);

  // Lips
  drawContour(LIPS_OUTER, 'rgba(0, 240, 255, 0.7)', 1.1, true);

  // 3. Nose Tip Target Crosshair
  if (landmarks[1]) {
    const nosePt = mapNormalizedToScreen(landmarks[1].x, landmarks[1].y, transform, true);
    ctx.strokeStyle = '#FFB000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(nosePt.x - 7, nosePt.y);
    ctx.lineTo(nosePt.x + 7, nosePt.y);
    ctx.moveTo(nosePt.x, nosePt.y - 7);
    ctx.lineTo(nosePt.x, nosePt.y + 7);
    ctx.stroke();

    ctx.fillStyle = '#FFB000';
    ctx.fillRect(nosePt.x - 1.5, nosePt.y - 1.5, 3, 3);
  }

  // 4. Ocular & Iris Reticles
  drawIrisReticle(ctx, landmarks[IRIS_LEFT_CENTER], transform, angle, 'L-IRIS');
  drawIrisReticle(ctx, landmarks[IRIS_RIGHT_CENTER], transform, -angle, 'R-IRIS');

  // 5. Dynamic Corner-Bracket Bounding Box around Face
  if (boundingBox) {
    drawTargetBoundingBox(ctx, boundingBox, 'TARGET: [BIO_TAG #8042-A]', '#00F0FF');
  }

  ctx.restore();
}

function drawIrisReticle(
  ctx: CanvasRenderingContext2D,
  irisCenterLm: { x: number; y: number } | undefined,
  transform: ScreenTransform,
  angle: number,
  label: string
) {
  if (!irisCenterLm) return;

  const pt = mapNormalizedToScreen(irisCenterLm.x, irisCenterLm.y, transform, true);
  const r = 10;

  ctx.save();
  ctx.translate(pt.x, pt.y);

  // Inner precision circle
  ctx.strokeStyle = '#00F0FF';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  // Outer segmented rotating ring
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(0, 255, 136, 0.85)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cross ticks
  ctx.beginPath();
  ctx.moveTo(-r - 3, 0);
  ctx.lineTo(-r + 1, 0);
  ctx.moveTo(r - 1, 0);
  ctx.lineTo(r + 3, 0);
  ctx.moveTo(0, -r - 3);
  ctx.lineTo(0, -r + 1);
  ctx.moveTo(0, r - 1);
  ctx.lineTo(0, r + 3);
  ctx.stroke();

  ctx.restore();

  // Floating Micro-Tag
  ctx.save();
  ctx.font = '8px "JetBrains Mono", monospace';
  ctx.fillStyle = '#00FF88';
  ctx.fillText(`${label}`, pt.x + 16, pt.y - 12);
  ctx.restore();
}

function drawHandSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: { x: number; y: number; z: number }[],
  transform: ScreenTransform,
  metrics: KinematicMetrics,
  handIdx: number,
  showTelemetry: boolean
) {
  ctx.save();

  const isLocked = metrics.isPinching;
  const mainColor = isLocked ? '#FF2A2A' : metrics.handedness === 'R-HAND' ? '#00F0FF' : '#FFB000';
  const glowColor = isLocked ? 'rgba(255, 42, 42, 0.45)' : 'rgba(0, 240, 255, 0.35)';

  // 1. Draw Bone Connections
  ctx.strokeStyle = mainColor;
  ctx.lineWidth = 1.5;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 5;

  HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
    const p1 = mapNormalizedToScreen(landmarks[startIdx].x, landmarks[startIdx].y, transform, true);
    const p2 = mapNormalizedToScreen(landmarks[endIdx].x, landmarks[endIdx].y, transform, true);

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  });

  ctx.shadowBlur = 0;

  // 2. Draw Joint Micro-Nodes with Glowing Pips (Additive)
  landmarks.forEach(lm => {
    const pt = mapNormalizedToScreen(lm.x, lm.y, transform, true);

    ctx.fillStyle = '#05080A';
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle inner glowing core
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 3. Fingertip Precision Targeting Reticles + Subtle Lens Flare Glints
  FINGERTIP_INDICES.forEach(item => {
    const lm = landmarks[item.index];
    const pt = mapNormalizedToScreen(lm.x, lm.y, transform, true);
    const r = 5.5;

    ctx.strokeStyle = item.index === 8 ? (isLocked ? '#FF2A2A' : '#00FF88') : mainColor;
    ctx.lineWidth = 1.2;

    // Reticle circle
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Cross ticks
    ctx.beginPath();
    ctx.moveTo(pt.x - r - 2, pt.y);
    ctx.lineTo(pt.x + r + 2, pt.y);
    ctx.moveTo(pt.x, pt.y - r - 2);
    ctx.lineTo(pt.x, pt.y + r + 2);
    ctx.stroke();

    // Additive Lens Flare Glint at Fingertips
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = item.index === 8 ? (isLocked ? 'rgba(255, 42, 42, 0.7)' : 'rgba(0, 255, 136, 0.7)') : 'rgba(0, 240, 255, 0.6)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(pt.x - 9, pt.y);
    ctx.lineTo(pt.x + 9, pt.y);
    ctx.moveTo(pt.x, pt.y - 9);
    ctx.lineTo(pt.x, pt.y + 9);
    ctx.stroke();
    ctx.restore();

    // Micro-label
    ctx.font = '7.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#D2E7F5';
    ctx.fillText(item.name, pt.x + 8, pt.y - 4);
  });

  // 4. Pinch Targeting Line (Thumb to Index)
  const thumbPt = mapNormalizedToScreen(landmarks[4].x, landmarks[4].y, transform, true);
  const indexPt = mapNormalizedToScreen(landmarks[8].x, landmarks[8].y, transform, true);

  ctx.strokeStyle = isLocked ? '#FF2A2A' : 'rgba(255, 176, 0, 0.7)';
  ctx.lineWidth = isLocked ? 2 : 1;
  ctx.setLineDash(isLocked ? [] : [3, 3]);
  ctx.beginPath();
  ctx.moveTo(thumbPt.x, thumbPt.y);
  ctx.lineTo(indexPt.x, indexPt.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Pinch indicator pill
  const midX = (thumbPt.x + indexPt.x) / 2;
  const midY = (thumbPt.y + indexPt.y) / 2;
  ctx.fillStyle = isLocked ? '#FF2A2A' : '#0B1116';
  ctx.strokeStyle = isLocked ? '#FF2A2A' : '#FFB000';
  ctx.lineWidth = 1;
  ctx.fillRect(midX - 22, midY - 9, 44, 16);
  ctx.strokeRect(midX - 22, midY - 9, 44, 16);

  ctx.fillStyle = isLocked ? '#FFFFFF' : '#FFB000';
  ctx.font = '8px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(isLocked ? 'PINCH LOCK' : `${metrics.pinchDistanceMm}mm`, midX, midY + 3);
  ctx.textAlign = 'left';

  // 5. Hand Corner-Bracket Bounding Box
  if (metrics.boundingBox) {
    drawTargetBoundingBox(
      ctx,
      metrics.boundingBox,
      `[${metrics.handedness}: ${metrics.confidence}%]`,
      mainColor
    );
  }

  // 6. Floating Tactical Callout Leader Line
  if (showTelemetry) {
    const wristPt = mapNormalizedToScreen(landmarks[0].x, landmarks[0].y, transform, true);
    drawFloatingCallout(ctx, wristPt, metrics, mainColor, handIdx);
  }

  ctx.restore();
}

function drawTargetBoundingBox(
  ctx: CanvasRenderingContext2D,
  box: { minX: number; minY: number; maxX: number; maxY: number },
  label: string,
  color: string
) {
  const { minX, minY, maxX, maxY } = box;
  const bracketLen = 14;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;

  // Top-Left
  ctx.beginPath();
  ctx.moveTo(minX, minY + bracketLen);
  ctx.lineTo(minX, minY);
  ctx.lineTo(minX + bracketLen, minY);
  ctx.stroke();

  // Top-Right
  ctx.beginPath();
  ctx.moveTo(maxX - bracketLen, minY);
  ctx.lineTo(maxX, minY);
  ctx.lineTo(maxX, minY + bracketLen);
  ctx.stroke();

  // Bottom-Left
  ctx.beginPath();
  ctx.moveTo(minX, maxY - bracketLen);
  ctx.lineTo(minX, maxY);
  ctx.lineTo(minX + bracketLen, maxY);
  ctx.stroke();

  // Bottom-Right
  ctx.beginPath();
  ctx.moveTo(maxX - bracketLen, maxY);
  ctx.lineTo(maxX, maxY);
  ctx.lineTo(maxX, maxY - bracketLen);
  ctx.stroke();

  // Label tag above box
  ctx.font = '8.5px "JetBrains Mono", monospace';
  ctx.fillStyle = color;
  ctx.fillText(label, minX + 2, minY - 6);

  ctx.restore();
}

function drawFloatingCallout(
  ctx: CanvasRenderingContext2D,
  origin: { x: number; y: number },
  metrics: KinematicMetrics,
  color: string,
  index: number
) {
  const isRightSide = origin.x > 300;
  const dirX = isRightSide ? 1 : -1;

  const elbowX = origin.x + dirX * 40;
  const elbowY = origin.y + (index === 0 ? 30 : -30);
  const boxX = elbowX + dirX * 20;
  const boxY = elbowY - 14;

  const boxW = 160;
  const boxH = 68;
  const renderX = isRightSide ? boxX : boxX - boxW;

  ctx.save();

  // Diagonal Leader Line
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(origin.x, origin.y);
  ctx.lineTo(elbowX, elbowY);
  ctx.lineTo(boxX, elbowY);
  ctx.stroke();

  // Small node at origin
  ctx.fillStyle = color;
  ctx.fillRect(origin.x - 2, origin.y - 2, 4, 4);

  // Floating Chamfered Bracket Card
  ctx.fillStyle = 'rgba(10, 16, 22, 0.88)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.rect(renderX, boxY, boxW, boxH);
  ctx.fill();
  ctx.stroke();

  // Telemetry Text
  ctx.font = '8.5px "JetBrains Mono", monospace';
  ctx.fillStyle = '#00F0FF';
  ctx.fillText(`TARGET: [${metrics.handedness}]`, renderX + 8, boxY + 14);

  ctx.fillStyle = '#D2E7F5';
  ctx.fillText(`PINCH DIST: ${metrics.pinchDistanceMm} mm`, renderX + 8, boxY + 26);
  ctx.fillText(`INDEX FLEX: ${metrics.indexFlexionDeg}°`, renderX + 8, boxY + 38);
  ctx.fillText(
    `WRIST: ${formatSignedCoord(metrics.wristPos.x)}, ${formatSignedCoord(metrics.wristPos.y)}, ${formatSignedCoord(metrics.wristPos.z)}`,
    renderX + 8,
    boxY + 50
  );

  ctx.fillStyle = metrics.isPinching ? '#FF2A2A' : '#00FF88';
  ctx.fillText(`STATE: [${metrics.gesture}]`, renderX + 8, boxY + 62);

  ctx.restore();
}
