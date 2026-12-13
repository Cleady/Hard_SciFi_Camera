/**
 * Holographic Optical Lens & Gesture State Machine
 * Handles Fist -> Open Palm gesture trigger on physical right hand,
 * exponential LERP smoothing, and 60 FPS multi-layered counter-rotating
 * hard sci-fi holographic optical lens rendering with additive glow.
 */

import type { ScreenTransform } from './coordinateMapping';
import { mapNormalizedToScreen } from './coordinateMapping';
import { evaluateHandPoses, euclideanDistance2D } from './kinematicMath';
import { tacticalAudio } from './audioSynthesizer';

export interface HoloGestureState {
  isActive: boolean;
  deploymentProgress: number; // 0.0 (retracted) to 1.0 (deployed)
  targetX: number;
  targetY: number;
  lerpedX: number;
  lerpedY: number;
  targetRadius: number;
  lerpedRadius: number;
  lastHandSeenTime: number;
  fistLockedTime: number | null;
  lastGestureState: 'FIST' | 'OPEN_PALM' | 'OTHER';
}

export class HoloLensController {
  private state: HoloGestureState = {
    isActive: false,
    deploymentProgress: 0,
    targetX: 0,
    targetY: 0,
    lerpedX: 0,
    lerpedY: 0,
    targetRadius: 70,
    lerpedRadius: 70,
    lastHandSeenTime: 0,
    fistLockedTime: null,
    lastGestureState: 'OTHER'
  };

  private rotationAngle1 = 0;
  private rotationAngle2 = 0;
  private rotationAngle3 = 0;
  private pulsePhase = 0;

  // Orbiting plexus vertices for surrounding aura
  private auraVertices: { angle: number; radiusFactor: number; speed: number; phase: number }[] = [];

  constructor() {
    // Initialize 14 orbiting aura nodes with varied radiuses and speeds
    for (let i = 0; i < 14; i++) {
      this.auraVertices.push({
        angle: (i / 14) * Math.PI * 2,
        radiusFactor: 1.15 + (i % 3) * 0.12,
        speed: 0.008 + (i % 4) * 0.004 * (i % 2 === 0 ? 1 : -1),
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  /**
   * Update gesture detection and holographic lens state machine
   */
  public update(
    handLandmarksList: { x: number; y: number; z: number }[][],
    handednesses: { categoryName: string; score: number }[][],
    transform: ScreenTransform,
    onLog: (tag: 'GESTURE' | 'HOLO', msg: string) => void
  ): boolean {
    const now = performance.now();

    // Find user's physical right hand:
    // In mirrored webcam feed, user's physical right hand is either labeled "Left" by MediaPipe
    // or located on the user's right side (mirrored screen right X > 0.35).
    let rightHandIndex = -1;
    for (let i = 0; i < handLandmarksList.length; i++) {
      const category = handednesses[i]?.[0]?.categoryName;
      // In mirrored webcam, MediaPipe 'Left' corresponds to user's physical right hand
      // We also check 'Right' if only 1 hand is visible to make it seamless
      if (category === 'Left' || handLandmarksList.length === 1) {
        rightHandIndex = i;
        break;
      }
    }

    if (rightHandIndex !== -1 && handLandmarksList[rightHandIndex]) {
      const landmarks = handLandmarksList[rightHandIndex];
      this.state.lastHandSeenTime = now;

      const { isFist, isOpenPalm, palmCenter } = evaluateHandPoses(landmarks);

      // Map palm center to screen pixels
      const screenCenter = mapNormalizedToScreen(palmCenter.x, palmCenter.y, transform, true);
      const wristPt = mapNormalizedToScreen(landmarks[0].x, landmarks[0].y, transform, true);
      const middleMcpPt = mapNormalizedToScreen(landmarks[9].x, landmarks[9].y, transform, true);

      // Apparent palm pixel scale
      const handDist = euclideanDistance2D(wristPt.x, wristPt.y, middleMcpPt.x, middleMcpPt.y) || 70;
      const targetRadius = Math.max(50, Math.min(140, handDist * 1.35));

      this.state.targetX = screenCenter.x;
      this.state.targetY = screenCenter.y;
      this.state.targetRadius = targetRadius;

      // Gesture State Machine:
      // Condition 1: Hand forms FIST
      if (isFist) {
        if (this.state.lastGestureState !== 'FIST') {
          this.state.fistLockedTime = now;
          this.state.lastGestureState = 'FIST';
          tacticalAudio.playGesturePip();
          onLog('GESTURE', 'R_HAND: FIST_LOCKED [GESTURE DETECTED]');
        }
      }
      // Condition 2: Hand transitions from FIST to OPEN PALM within 1.2s (1200ms)
      else if (isOpenPalm) {
        if (this.state.fistLockedTime && now - this.state.fistLockedTime <= 1200) {
          // Toggle active state
          this.state.isActive = !this.state.isActive;
          this.state.fistLockedTime = null; // Reset

          if (this.state.isActive) {
            tacticalAudio.playHoloDeploy();
            onLog('HOLO', 'OPTICAL_LENS DEPLOYED [R_PALM ANCHOR]');
          } else {
            tacticalAudio.playHoloRetract();
            onLog('HOLO', 'OPTICAL_LENS RETRACTED [STANDBY]');
          }
        }
        this.state.lastGestureState = 'OPEN_PALM';
      } else {
        // If fist was held longer than 1.4s without opening, timeout
        if (this.state.fistLockedTime && now - this.state.fistLockedTime > 1400) {
          this.state.fistLockedTime = null;
        }
        this.state.lastGestureState = 'OTHER';
      }
    } else {
      // Hand not seen in frame
      if (this.state.isActive && now - this.state.lastHandSeenTime > 1500) {
        // Auto-dismiss after 1.5s hand absence
        this.state.isActive = false;
        tacticalAudio.playHoloRetract();
        onLog('HOLO', 'OPTICAL_LENS DISMISSED (HAND LOST > 1.5s)');
      }
    }

    // Exponential smoothing (LERP) for position and scale
    if (this.state.lerpedX === 0 && this.state.lerpedY === 0) {
      this.state.lerpedX = this.state.targetX;
      this.state.lerpedY = this.state.targetY;
      this.state.lerpedRadius = this.state.targetRadius;
    } else {
      const lerpSpeed = 0.22;
      this.state.lerpedX += (this.state.targetX - this.state.lerpedX) * lerpSpeed;
      this.state.lerpedY += (this.state.targetY - this.state.lerpedY) * lerpSpeed;
      this.state.lerpedRadius += (this.state.targetRadius - this.state.lerpedRadius) * lerpSpeed;
    }

    // Elastic animation for deployment progress (0.0 to 1.0)
    const targetProgress = this.state.isActive ? 1.0 : 0.0;
    const progressSpeed = this.state.isActive ? 0.12 : 0.16;
    this.state.deploymentProgress += (targetProgress - this.state.deploymentProgress) * progressSpeed;

    if (Math.abs(this.state.deploymentProgress - targetProgress) < 0.005) {
      this.state.deploymentProgress = targetProgress;
    }

    // Advance rotation velocities
    this.rotationAngle1 = (this.rotationAngle1 + 0.022) % (Math.PI * 2);
    this.rotationAngle2 = (this.rotationAngle2 - 0.016) % (Math.PI * 2);
    this.rotationAngle3 = (this.rotationAngle3 + 0.009) % (Math.PI * 2);
    this.pulsePhase = (this.pulsePhase + 0.06) % (Math.PI * 2);

    // Update aura vertices
    this.auraVertices.forEach(v => {
      v.angle = (v.angle + v.speed) % (Math.PI * 2);
      v.phase = (v.phase + 0.04) % (Math.PI * 2);
    });

    return this.state.deploymentProgress > 0.01;
  }

  /**
   * Render the complete multi-layer Holographic Optical Lens
   */
  public render(ctx: CanvasRenderingContext2D) {
    if (this.state.deploymentProgress <= 0.01) return;

    const { lerpedX: cx, lerpedY: cy, lerpedRadius: baseR, deploymentProgress: progress } = this.state;
    // Elastic scale pop-in curve
    const elasticScale = Math.sin((progress * Math.PI) / 2) * (1 + 0.08 * Math.sin(progress * Math.PI));
    const r = baseR * elasticScale;
    const alpha = Math.min(1, progress * 1.2);

    ctx.save();
    ctx.translate(cx, cy);

    // ========================================================
    // 1. LUMINOUS CORE: Glowing Radial Energy Core
    // ========================================================
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const corePulse = 1 + 0.15 * Math.sin(this.pulsePhase * 2);
    const coreR = Math.max(6, r * 0.22 * corePulse);

    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, coreR * 2.2);
    coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * alpha})`);
    coreGrad.addColorStop(0.2, `rgba(0, 240, 255, ${0.75 * alpha})`);
    coreGrad.addColorStop(0.6, `rgba(0, 102, 255, ${0.35 * alpha})`);
    coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Central crosshair pip
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 * alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-coreR * 0.8, 0);
    ctx.lineTo(coreR * 0.8, 0);
    ctx.moveTo(0, -coreR * 0.8);
    ctx.lineTo(0, coreR * 0.8);
    ctx.stroke();
    ctx.restore();

    // ========================================================
    // 2. MECHANICAL IRIS / APERTURE RINGS (Counter-Rotating)
    // ========================================================
    ctx.save();
    // Inner Ring: Rotating clockwise with thick shutter segments
    ctx.save();
    ctx.rotate(this.rotationAngle1);
    const irisInnerR = r * 0.48;

    ctx.strokeStyle = `rgba(0, 240, 255, ${0.85 * alpha})`;
    ctx.lineWidth = 2.2;
    ctx.shadowColor = '#00F0FF';
    ctx.shadowBlur = 6;

    // Draw 3 thick curved shutter blades
    const bladeSpan = (Math.PI * 2) / 3;
    for (let i = 0; i < 3; i++) {
      const startA = i * bladeSpan;
      const endA = startA + bladeSpan * 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, irisInnerR, startA, endA);
      ctx.stroke();

      // Blade inner triangular wedge
      ctx.fillStyle = `rgba(0, 240, 255, ${0.15 * alpha})`;
      ctx.beginPath();
      ctx.moveTo(Math.cos(startA) * irisInnerR, Math.sin(startA) * irisInnerR);
      ctx.lineTo(Math.cos(endA) * irisInnerR, Math.sin(endA) * irisInnerR);
      ctx.lineTo(Math.cos((startA + endA) / 2) * (irisInnerR * 0.72), Math.sin((startA + endA) / 2) * (irisInnerR * 0.72));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Middle Ring: Counter-Rotating counter-clockwise with fine tick marks
    ctx.save();
    ctx.rotate(this.rotationAngle2);
    const irisMidR = r * 0.74;

    ctx.strokeStyle = `rgba(0, 102, 255, ${0.75 * alpha})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, irisMidR, 0, Math.PI * 2);
    ctx.stroke();

    // 24 radial aperture ticks
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const tickLen = i % 6 === 0 ? 8 : 4;
      const x1 = Math.cos(a) * (irisMidR - tickLen);
      const y1 = Math.sin(a) * (irisMidR - tickLen);
      const x2 = Math.cos(a) * (irisMidR + tickLen);
      const y2 = Math.sin(a) * (irisMidR + tickLen);

      ctx.strokeStyle = i % 6 === 0 ? `rgba(255, 176, 0, ${0.85 * alpha})` : `rgba(0, 240, 255, ${0.5 * alpha})`;
      ctx.lineWidth = i % 6 === 0 ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();

    // ========================================================
    // 3. TACTICAL TELEMETRY RING: Circuit Blocks & Chromatic Accents
    // ========================================================
    ctx.save();
    ctx.rotate(this.rotationAngle3);
    const outerR = r * 1.0;

    // Segmented outer circuit ring
    ctx.strokeStyle = `rgba(0, 240, 255, ${0.9 * alpha})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 6, 4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Chromatic accent brackets (Electric Cyan, Neon Blue, Magenta)
    const accentColors = ['#00F0FF', '#0066FF', '#FF4D94', '#00F0FF'];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.15;
      const span = 0.45;
      ctx.strokeStyle = accentColors[i];
      ctx.lineWidth = 3;
      ctx.shadowColor = accentColors[i];
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, outerR + 4, a, a + span);
      ctx.stroke();
    }

    // Micro telemetry data labels on the ring
    ctx.font = '7.5px "JetBrains Mono", monospace';
    ctx.fillStyle = `rgba(0, 240, 255, ${0.85 * alpha})`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ['LENS.01', 'OPTIC.HEX', 'BIO.R_HAND', 'VEC.LOCK'].forEach((label, idx) => {
      const a = (idx * Math.PI) / 2;
      const lx = Math.cos(a) * (outerR + 14);
      const ly = Math.sin(a) * (outerR + 14);
      ctx.fillText(label, lx, ly);
    });

    ctx.restore();

    // ========================================================
    // 4. LOW-POLY PLEXUS AURA: Orbiting Geometric Nodes & Facets
    // ========================================================
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Calculate node coordinates
    const nodes = this.auraVertices.map(v => {
      const nodeR = outerR * (v.radiusFactor + 0.05 * Math.sin(v.phase));
      return {
        x: Math.cos(v.angle) * nodeR,
        y: Math.sin(v.angle) * nodeR,
        phase: v.phase
      };
    });

    // Draw connecting plexus lines and translucent geometric triangles
    ctx.strokeStyle = `rgba(0, 240, 255, ${0.25 * alpha})`;
    ctx.lineWidth = 0.8;

    for (let i = 0; i < nodes.length; i++) {
      const nextIdx = (i + 1) % nodes.length;
      const skipIdx = (i + 3) % nodes.length;

      // Connect perimeter edge
      ctx.beginPath();
      ctx.moveTo(nodes[i].x, nodes[i].y);
      ctx.lineTo(nodes[nextIdx].x, nodes[nextIdx].y);
      ctx.stroke();

      // Connect triangulation chord
      if (i % 2 === 0) {
        ctx.beginPath();
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.lineTo(nodes[skipIdx].x, nodes[skipIdx].y);
        ctx.stroke();

        // Shaded low-poly facet
        ctx.fillStyle = `rgba(0, 102, 255, ${0.06 * alpha * (1 + 0.4 * Math.sin(nodes[i].phase))})`;
        ctx.beginPath();
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.lineTo(nodes[nextIdx].x, nodes[nextIdx].y);
        ctx.lineTo(nodes[skipIdx].x, nodes[skipIdx].y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw glowing node vertices
    nodes.forEach((n, idx) => {
      const nodePulse = 1 + 0.3 * Math.sin(n.phase);
      const nodeR = 2.4 * nodePulse;

      ctx.fillStyle = idx % 3 === 0 ? `rgba(255, 77, 148, ${0.9 * alpha})` : `rgba(0, 240, 255, ${0.9 * alpha})`;
      ctx.shadowColor = idx % 3 === 0 ? '#FF4D94' : '#00F0FF';
      ctx.shadowBlur = 6;

      ctx.beginPath();
      ctx.arc(n.x, n.y, nodeR, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();

    // ========================================================
    // 5. ANCHOR RETICLE BRACKET & PALM VECTOR LINE
    // ========================================================
    ctx.strokeStyle = `rgba(255, 176, 0, ${0.7 * alpha})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, r * 1.15);
    ctx.lineTo(0, r * 1.35);
    ctx.lineTo(25, r * 1.35);
    ctx.stroke();

    ctx.font = '8px "JetBrains Mono", monospace';
    ctx.fillStyle = `rgba(255, 176, 0, ${0.85 * alpha})`;
    ctx.textAlign = 'left';
    ctx.fillText('HOLO_LENS // ACTIVE', 30, r * 1.35 + 3);

    ctx.restore();
  }

  public isLensActive(): boolean {
    return this.state.isActive;
  }

  public toggle() {
    this.state.isActive = !this.state.isActive;
    if (this.state.isActive) {
      tacticalAudio.playHoloDeploy();
    } else {
      tacticalAudio.playHoloRetract();
    }
  }
}

export const holoLensController = new HoloLensController();
