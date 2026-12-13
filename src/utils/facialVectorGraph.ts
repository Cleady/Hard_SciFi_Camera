/**
 * Facial Biometric Vector Graph & Geometric Plexus Overlay
 * Triangulated constellation graph connecting key structural facial landmarks,
 * glowing junction nodes, reactive low-poly facets, traveling data pulse particles,
 * and live vector callout brackets.
 */

import type { ScreenTransform } from './coordinateMapping';
import { mapNormalizedToScreen } from './coordinateMapping';
import { formatDegrees } from './formatters';

// Curated 38 key structural facial landmarks
export const VECTOR_GRAPH_NODES = [
  10,  // Forehead top center
  67,  // Forehead left
  109, // Forehead inner left
  338, // Forehead inner right
  297, // Forehead right
  103, // Forehead outer left
  332, // Forehead outer right
  234, // Left temple / zygomatic arch
  454, // Right temple / zygomatic arch
  70,  // Left brow peak
  105, // Left brow crest
  107, // Left brow inner
  336, // Right brow inner
  334, // Right brow crest
  300, // Right brow peak
  168, // Glabella / bridge top
  197, // Mid nose bridge
  5,   // Lower nose crest
  1,   // Nose tip
  33,  // Left eye outer corner
  133, // Left eye inner corner
  362, // Right eye inner corner
  263, // Right eye outer corner
  116, // Left cheek apex
  123, // Left lower cheek
  345, // Right cheek apex
  352, // Right lower cheek
  61,  // Left mouth corner
  291, // Right mouth corner
  0,   // Upper lip center
  17,  // Lower lip center
  148, // Jaw lower left
  176, // Chin left
  152, // Chin apex
  377, // Chin right
  400, // Jaw lower right
  127, // Left cheek lateral
  356  // Right cheek lateral
];

// Clean structural triangulated edges connecting these nodes
export const VECTOR_GRAPH_EDGES: [number, number][] = [
  // Forehead crown
  [10, 109], [10, 338], [109, 67], [338, 297], [67, 103], [297, 332],
  [109, 168], [338, 168], [67, 70], [297, 300], [103, 234], [332, 454],

  // Eyebrows & Glabella
  [70, 105], [105, 107], [107, 168], [168, 336], [336, 334], [334, 300],
  [107, 133], [336, 362], [70, 33], [300, 263],

  // Eyes & Temple
  [234, 33], [33, 133], [133, 197], [197, 362], [362, 263], [263, 454],
  [33, 116], [263, 345],

  // Nose Bridge & Cheeks
  [168, 197], [197, 5], [5, 1],
  [197, 116], [197, 345], [1, 116], [1, 345],
  [116, 127], [345, 356], [127, 234], [356, 454],

  // Cheeks to Mouth & Jaw
  [116, 123], [345, 352],
  [116, 61], [345, 291], [1, 0], [0, 61], [0, 291],
  [61, 17], [291, 17],
  [123, 148], [352, 400], [61, 148], [291, 400],

  // Jawline & Chin
  [148, 176], [176, 152], [152, 377], [377, 400],
  [17, 152], [176, 17], [377, 17]
];

// Structural Triangles for reactive low-poly facet shading
export const VECTOR_GRAPH_TRIANGLES: [number, number, number][] = [
  [10, 109, 168],
  [10, 338, 168],
  [109, 67, 168],
  [338, 297, 168],
  [67, 70, 105],
  [297, 300, 334],
  [105, 107, 168],
  [334, 336, 168],
  [168, 197, 133],
  [168, 197, 362],
  [197, 1, 116],
  [197, 1, 345],
  [116, 127, 234],
  [345, 356, 454],
  [116, 33, 234],
  [345, 263, 454],
  [1, 0, 61],
  [1, 0, 291],
  [116, 1, 61],
  [345, 1, 291],
  [61, 17, 148],
  [291, 17, 400],
  [148, 176, 17],
  [400, 377, 17],
  [176, 152, 17],
  [377, 152, 17]
];

// Data pulse particle traveling along constellation edges
interface DataPulse {
  fromNode: number;
  toNode: number;
  progress: number;
  speed: number;
  color: string;
}

export class FacialVectorGraphRenderer {
  private pulses: DataPulse[] = [];

  constructor() {
    // Initialize 8 data pulse particles
    const colors = ['#00F0FF', '#00FF88', '#FFB000', '#00F0FF', '#FF4D94'];
    for (let i = 0; i < 8; i++) {
      const edge = VECTOR_GRAPH_EDGES[Math.floor(Math.random() * VECTOR_GRAPH_EDGES.length)];
      this.pulses.push({
        fromNode: edge[0],
        toNode: edge[1],
        progress: Math.random(),
        speed: 0.012 + Math.random() * 0.015,
        color: colors[i % colors.length]
      });
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    landmarks: { x: number; y: number; z: number }[],
    transform: ScreenTransform,
    headPose: { pitch: number; yaw: number; roll: number }
  ) {
    if (landmarks.length < 468) return;

    ctx.save();

    // Map all 38 vector nodes to screen coordinates
    const nodeCoords = new Map<number, { x: number; y: number }>();
    VECTOR_GRAPH_NODES.forEach(idx => {
      if (landmarks[idx]) {
        nodeCoords.set(idx, mapNormalizedToScreen(landmarks[idx].x, landmarks[idx].y, transform, true));
      }
    });

    // 1. Reactive Low-Poly Facet Shading
    // Intensity reacts dynamically to head yaw/pitch
    const yawFactor = Math.min(1, Math.abs(headPose.yaw) / 45);
    const baseOpacity = 0.05 + 0.06 * (1 - yawFactor);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    VECTOR_GRAPH_TRIANGLES.forEach(([i1, i2, i3], tIdx) => {
      const p1 = nodeCoords.get(i1);
      const p2 = nodeCoords.get(i2);
      const p3 = nodeCoords.get(i3);

      if (p1 && p2 && p3) {
        // Gradient fill based on position and tilt
        const facetShimmer = 1 + 0.3 * Math.sin(tIdx + performance.now() * 0.003);
        const facetAlpha = Math.min(0.18, Math.max(0.02, baseOpacity * facetShimmer));

        ctx.fillStyle = tIdx % 2 === 0
          ? `rgba(0, 240, 255, ${facetAlpha})`
          : `rgba(0, 102, 255, ${facetAlpha * 1.2})`;

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.fill();
      }
    });
    ctx.restore();

    // 2. Crisp Graph Edges
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    VECTOR_GRAPH_EDGES.forEach(([from, to]) => {
      const p1 = nodeCoords.get(from);
      const p2 = nodeCoords.get(to);
      if (p1 && p2) {
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
      }
    });
    ctx.stroke();

    // 3. Glowing Junction Nodes (Additive Blend)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    nodeCoords.forEach((pt, idx) => {
      const isKeyJunction = [10, 168, 1, 152, 234, 454].includes(idx);
      const radius = isKeyJunction ? 3.0 : 1.8;

      ctx.fillStyle = isKeyJunction ? '#00FF88' : '#00F0FF';
      ctx.shadowColor = isKeyJunction ? '#00FF88' : '#00F0FF';
      ctx.shadowBlur = isKeyJunction ? 8 : 4;

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // 4. Animated Traveling Data Pulses along Edges
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    this.pulses.forEach(pulse => {
      const p1 = nodeCoords.get(pulse.fromNode);
      const p2 = nodeCoords.get(pulse.toNode);

      if (p1 && p2) {
        pulse.progress += pulse.speed;

        // Current particle position
        const px = p1.x + (p2.x - p1.x) * pulse.progress;
        const py = p1.y + (p2.y - p1.y) * pulse.progress;

        // Trail start
        const trailProg = Math.max(0, pulse.progress - 0.2);
        const tx = p1.x + (p2.x - p1.x) * trailProg;
        const ty = p1.y + (p2.y - p1.y) * trailProg;

        // Draw particle streak
        ctx.strokeStyle = pulse.color;
        ctx.lineWidth = 1.6;
        ctx.shadowColor = pulse.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();

        // Particle head
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // When reached destination, transition to adjacent edge
        if (pulse.progress >= 1.0) {
          pulse.progress = 0;
          pulse.fromNode = pulse.toNode;
          // Find adjacent edges
          const connected = VECTOR_GRAPH_EDGES.filter(
            e => e[0] === pulse.fromNode || e[1] === pulse.fromNode
          );
          if (connected.length > 0) {
            const nextEdge = connected[Math.floor(Math.random() * connected.length)];
            pulse.toNode = nextEdge[0] === pulse.fromNode ? nextEdge[1] : nextEdge[0];
          }
        }
      }
    });
    ctx.restore();

    // 5. Dynamic Vector Callout Brackets
    // Callout 1: Cranial Axis (From Glabella node 168)
    const glabellaPt = nodeCoords.get(168);
    if (glabellaPt) {
      this.drawVectorCallout(
        ctx,
        glabellaPt,
        -1,
        -40,
        'CRANIAL_AXIS',
        `PITCH: ${formatDegrees(headPose.pitch)} | YAW: ${formatDegrees(headPose.yaw)}`,
        '#00F0FF'
      );
    }

    // Callout 2: Vector Symmetry (From Right Cheek node 345)
    const cheekPt = nodeCoords.get(345);
    if (cheekPt) {
      this.drawVectorCallout(
        ctx,
        cheekPt,
        1,
        -20,
        'VEC_SYMMETRY',
        'ALIGN: 99.4% [NOMINAL]',
        '#00FF88'
      );
    }

    // Callout 3: Mandibular Axis (From Chin node 152)
    const chinPt = nodeCoords.get(152);
    if (chinPt) {
      this.drawVectorCallout(
        ctx,
        chinPt,
        1,
        28,
        'MANDIBULAR_VEC',
        `ROLL: ${formatDegrees(headPose.roll)}`,
        '#FFB000'
      );
    }

    ctx.restore();
  }

  private drawVectorCallout(
    ctx: CanvasRenderingContext2D,
    origin: { x: number; y: number },
    dirX: number,
    offsetY: number,
    title: string,
    val: string,
    color: string
  ) {
    const elbowX = origin.x + dirX * 36;
    const elbowY = origin.y + offsetY;
    const lineEndX = elbowX + dirX * 30;

    ctx.save();
    // Leader line
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(elbowX, elbowY);
    ctx.lineTo(lineEndX, elbowY);
    ctx.stroke();

    // Node pip
    ctx.fillStyle = color;
    ctx.fillRect(origin.x - 2, origin.y - 2, 4, 4);

    // Text label
    const textX = dirX > 0 ? lineEndX + 6 : lineEndX - 6;
    ctx.textAlign = dirX > 0 ? 'left' : 'right';
    ctx.font = '8px "JetBrains Mono", monospace';

    ctx.fillStyle = color;
    ctx.fillText(title, textX, elbowY - 4);
    ctx.fillStyle = '#D2E7F5';
    ctx.fillText(val, textX, elbowY + 8);

    ctx.restore();
  }
}

export const facialVectorGraphRenderer = new FacialVectorGraphRenderer();
