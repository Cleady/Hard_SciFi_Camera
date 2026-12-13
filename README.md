# TAC-AVIONICS // Hard Sci-Fi Computer Vision Biometric Scanner & HUD

A real-time, 60 FPS **Computer Vision Biometric Scanner & Tactical Avionics HUD** built with **React, TypeScript, Vite, MediaPipe Tasks Vision (GPU/WebGL)**, and packaged as a standalone portable Windows desktop app via **Electron**.

Inspired by the hard sci-fi telemetry aesthetics of *The Expanse*, *Blade Runner 2049*, and modern aerospace avionics HUDs—featuring razor-sharp 1px hairlines, obsidian glass panels (`#05080A`), Tactical Cyan (`#00F0FF`), Telemetry Amber (`#FFB000`), Alert Red (`#FF2A2A`), and tabular monospace typography.

---

## Key Features

### 1. Real-Time Computer Vision (Client-Side GPU/WebGL)
- **Hand & Skeletal Kinematics (`HandLandmarker`, up to 2 hands):**
  - 21-point skeletal bone connections, glowing micro-nodes, and fingertip targeting reticles with additive lens-flare glints.
  - Real-time floating leader callouts displaying Handedness (`L-HAND` / `R-HAND`), Pinch Distance (mm), Index Finger Flexion Angle (`deg`), 3D wrist coordinates `(X, Y, Z)`, and gesture state (`PINCH LOCK`, `FIST`, `OPEN PALM`, `POINT`, `PEACE`).
  - Dynamic corner-bracket bounding boxes around each detected hand.
- **Facial Biometric Topology (`FaceLandmarker`, 478 landmarks + blendshapes):**
  - Tactical wireframe contours for jawline, cheekbones, brow ridges, nose bridge, eyes, and lips with low-opacity structural triangulation.
  - Counter-rotating circular ocular/iris tracking reticles locked onto both pupils.
  - Live Biometric Telemetry Card showing Head Attitude Euler Angles (`Pitch`, `Yaw`, `Roll`), Ocular Gaze state, Eye Blink percentages, and Jaw Aperture meter.
- **Facial Biometric Vector Graph (Geometric Plexus Overlay):**
  - 38-node triangulated constellation graph across key cranial and facial landmarks.
  - Head-pose-reactive low-poly translucent facet shading and animated glowing data pulse particles traveling along graph edges.
  - Live vector callout brackets (`CRANIAL_AXIS`, `VEC_SYMMETRY`, `MANDIBULAR_VEC`).

### 2. Interactive Holographic Optical Lens (`Fist -> Open Palm`)
- **Gesture State Machine:** Closing the physical right hand into a **FIST** and opening into an **OPEN PALM** within `1.2s` deploys a multi-layered holographic optical lens anchored to the palm center. Repeating the gesture (or removing the hand for `>1.5s`) smoothly retracts it.
- **Physics & Visuals:** Exponential smoothing (LERP) for position and distance-based dynamic scaling, luminous radial core, counter-rotating mechanical iris blades, segmented telemetry circuit rings (`#00F0FF`, `#0066FF`, `#FF4D94`), and a 14-node orbiting low-poly plexus aura with additive bloom (`globalCompositeOperation = 'lighter'`).

### 3. Tactical HUD Chrome, Audio & Controls
- **Optic Feed Filters:** Switch live between `TACTICAL`, `RAW`, `NIGHT-VISION`, and `MONOCHROME` modes, layered with CRT scanlines, radial vignette, and radar sweep.
- **Web Audio Synthesizer:** Zero-asset synthesized aerospace UI clicks, biometric target lock chimes, pinch alerts, holographic deployment/retraction sweeps, and camera shutter SFX.
- **Control Dock:** Independent real-time toggles for `HANDS`, `HOLO LENS`, `FACE`, `VEC GRAPH`, `DATA`, `OPTIC` filter, `AUDIO`, `CAPTURE` (downloads composite PNG snapshot with HUD baked in), and `FULLSCREEN` (`F11`).
- **System Micro-Terminal (`TTY_0`):** Live timestamped telemetry log for system, CV lock, gesture, and hologram events.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, HTML5 Canvas 2D
- **Computer Vision:** `@mediapipe/tasks-vision` (`HandLandmarker` & `FaceLandmarker`, GPU delegate with automatic CPU fallback)
- **Desktop Packaging:** Electron + `electron-builder` (Windows Portable `.exe`)
- **Icons & Typography:** `lucide-react`, `JetBrains Mono`, `Share Tech Mono`, `Rajdhani`

---

## Project Structure

```text
Hard_SciFi_Camera/
├── electron/
│   └── main.cjs                  # Electron main process (GPU flags, media permissions, F11, downloads)
├── public/
│   └── wasm/                     # Local MediaPipe Vision WASM runtime fallback
├── src/
│   ├── components/
│   │   ├── BiometricTargetCard.tsx
│   │   ├── CameraErrorScreen.tsx
│   │   ├── ControlDock.tsx
│   │   ├── CornerBrackets.tsx
│   │   ├── HudCanvas.tsx         # 60 FPS Canvas overlay & coordinate sync
│   │   ├── LateralTelemetry.tsx
│   │   ├── LoadingScreen.tsx
│   │   ├── MicroTerminalLog.tsx
│   │   └── TopAvionicsBar.tsx
│   ├── services/
│   │   └── visionService.ts      # MediaPipe FilesetResolver + Landmarkers lifecycle
│   ├── styles/
│   │   └── hud.css               # Hard sci-fi palette, filters, scanlines, chamfers
│   ├── types/
│   │   └── hud.ts                # TypeScript interfaces for telemetry & config
│   ├── utils/
│   │   ├── audioSynthesizer.ts   # Procedural Web Audio API tactical SFX
│   │   ├── coordinateMapping.ts  # Object-fit cover & mirrored landmark mapping
│   │   ├── faceLandmarkContours.ts
│   │   ├── facialVectorGraph.ts  # 38-node constellation plexus & data pulses
│   │   ├── formatters.ts         # Zero-padded tabular telemetry formatters
│   │   ├── holoLensRenderer.ts   # Gesture state machine & Holographic Optical Lens
│   │   └── kinematicMath.ts      # 3D distances, finger flexion, gestures, Euler head pose
│   ├── App.tsx
│   └── main.tsx
├── electron-builder.json         # Portable Windows .exe build configuration
├── package.json
└── vite.config.ts                # Configured with base: './' for Electron file:// compatibility
```

---

## Getting Started

### Prerequisites
- Node.js 20+ and npm
- A working webcam (for live biometric tracking)

### 1. Install Dependencies
```bash
npm install
```

### 2. Run in Web Browser (Development)
```bash
npm run dev
```
Open `http://localhost:5173/` and allow webcam access.

### 3. Run in Electron (Development)
```bash
npm run electron:dev
```

### 4. Build Standalone Portable Windows `.exe`
```bash
npm run electron:build
```
The portable executable is generated at:
`release/Biometric HUD Scanner-Portable.exe`

*(Note: `release/` is excluded from Git via `.gitignore` because the compiled portable `.exe` exceeds GitHub's 100 MB file limit.)*

---

## Development Log (Engineering Journal)

### Phase 1: Core Architecture & Biometric HUD Foundation
1. **Project Scaffolding:** Initialized a Vite + React + TypeScript project and installed `@mediapipe/tasks-vision` and `lucide-react`. Copied MediaPipe WASM binaries to `public/wasm` as a local fallback alongside CDN delivery.
2. **Coordinate Mapping & Camera Pipeline:** Implemented `computeCoverTransform` and `mapNormalizedToScreen` in `src/utils/coordinateMapping.ts` to accurately match `object-fit: cover` aspect ratios and horizontal camera mirroring so canvas overlays lock pixel-perfectly to the video feed at 60 FPS.
3. **MediaPipe Vision Service:** Built `src/services/visionService.ts` to initialize `HandLandmarker` (up to 2 hands) and `FaceLandmarker` (478 landmarks, blendshapes, and transformation matrices) using the WebGL GPU delegate with automatic CPU fallback.
4. **Hard Sci-Fi Visual System:** Created `src/styles/hud.css` with obsidian glass panels, chamfered corners, scanline/vignette layers, radar sweep beam, and switchable optic filters (`TACTICAL`, `RAW`, `NIGHT-VISION`, `MONOCHROME`).
5. **HUD Components & Telemetry:** Implemented `TopAvionicsBar` (heading compass, FPS, latency, UTC clock), `CornerBrackets`, `LateralTelemetry`, `BiometricTargetCard`, `MicroTerminalLog`, `ControlDock`, `LoadingScreen`, `CameraErrorScreen`, and procedural Web Audio SFX (`audioSynthesizer.ts`).
6. **Snapshot Capture:** Added composite offscreen canvas rendering in `App.tsx` to bake the filtered webcam frame, HUD canvas overlay, and tactical watermark into downloadable PNG snapshots.

### Phase 2: Holographic Optical Lens, Additive Bloom & Facial Vector Graph
1. **Right-Hand Gesture State Machine:** Extended `src/utils/kinematicMath.ts` with `evaluateHandPoses` to compute finger curl/extension distances and palm center (`midpoint(0, 9)`). Built `HoloLensController` in `src/utils/holoLensRenderer.ts` to detect `FIST -> OPEN PALM` transitions within `1.2s` on the physical right hand, with auto-dismissal after `1.5s` of hand absence.
2. **Multi-Layered Holographic Lens Renderer:** Implemented LERP-smoothed position/scale tracking and an elastic pop-in animation rendering a luminous pulsing core, counter-rotating mechanical iris blades, segmented chromatic telemetry rings, and a 14-node orbiting low-poly plexus aura.
3. **Glow & Bloom Post-Processing:** Upgraded canvas rendering with isolated `ctx.globalCompositeOperation = 'lighter'` additive passes, controlled `shadowBlur`, and fingertip lens-flare glints without degrading 60 FPS performance.
4. **Facial Biometric Vector Graph:** Built `src/utils/facialVectorGraph.ts` connecting 38 key facial landmarks into a triangulated constellation with head-pose-reactive low-poly facets, traveling data-pulse particles, and dynamic vector callout brackets (`CRANIAL_AXIS`, `VEC_SYMMETRY`, `MANDIBULAR_VEC`).
5. **Control Dock & Responsive Layout:** Added independent `[HOLO LENS]` and `[VEC GRAPH]` toggle buttons, `[GESTURE]` / `[HOLO]` terminal log tags, synthesized deployment/retraction audio cues, and responsive panel positioning for narrower viewports.

### Phase 3: Standalone Portable Windows Desktop App (Electron)
1. **Electron Tooling:** Installed `electron`, `electron-builder`, `concurrently`, and `wait-on` as devDependencies.
2. **Main Process Setup:** Created `electron/main.cjs` with dark `#05080A` window background, `autoHideMenuBar: true`, `1280x720` default window, `F11` fullscreen support, GPU hardware acceleration switches, automatic `'media'`/`'camera'` permission grants, and `will-download` handling for frame captures.
3. **Production Asset Compatibility:** Updated `vite.config.ts` with `base: './'` and configured `visionService.ts` with CDN-first + local `./wasm` fallback so packaged `file://` builds load reliably.
4. **Portable Build Verification:** Configured `electron-builder.json` and `package.json` (`"main": "electron/main.cjs"`, `electron:dev`, `electron:build`) and successfully compiled `release/Biometric HUD Scanner-Portable.exe` (~114.7 MB).
