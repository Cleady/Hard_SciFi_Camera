import React, { useState, useEffect, useRef, useCallback } from 'react';
import { visionService, type VisionInitProgress } from './services/visionService';
import { tacticalAudio } from './utils/audioSynthesizer';
import { formatShortTimestamp } from './utils/formatters';
import type {
  HudLayerConfig,
  OpticFilterMode,
  TerminalLogEntry,
  KinematicMetrics,
  FaceBiometricMetrics,
  SystemPerformance
} from './types/hud';
import type { HandLandmarkerResult, FaceLandmarkerResult } from '@mediapipe/tasks-vision';

// Components
import { LoadingScreen } from './components/LoadingScreen';
import { CameraErrorScreen } from './components/CameraErrorScreen';
import { TopAvionicsBar } from './components/TopAvionicsBar';
import { CornerBrackets } from './components/CornerBrackets';
import { MicroTerminalLog } from './components/MicroTerminalLog';
import { BiometricTargetCard } from './components/BiometricTargetCard';
import { LateralTelemetry } from './components/LateralTelemetry';
import { ControlDock } from './components/ControlDock';
import { HudCanvas } from './components/HudCanvas';

export const App: React.FC = () => {
  // Video & Canvas Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Loading & Error States
  const [loading, setLoading] = useState<boolean>(true);
  const [initProgress, setInitProgress] = useState<VisionInitProgress>({
    step: 1,
    totalSteps: 4,
    message: 'ALLOCATING WASM RUNTIME FILES...'
  });
  const [cameraError, setCameraError] = useState<string | null>(null);

  // HUD Config
  const [config, setConfig] = useState<HudLayerConfig>({
    handSkeleton: true,
    faceTopology: true,
    vectorGraph: true,
    holoLens: true,
    telemetryData: true,
    ocularReticles: true,
    cornerChrome: true,
    boundingBrackets: true,
    audioEnabled: true,
    filterMode: 'TACTICAL'
  });

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Telemetry & Results
  const [handResults, setHandResults] = useState<HandLandmarkerResult | null>(null);
  const [faceResults, setFaceResults] = useState<FaceLandmarkerResult | null>(null);
  const [activeHands, setActiveHands] = useState<KinematicMetrics[]>([]);
  const [faceBiometrics, setFaceBiometrics] = useState<FaceBiometricMetrics>({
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

  // Performance
  const [performanceState, setPerformanceState] = useState<SystemPerformance>({
    fps: 60,
    inferenceLatencyMs: 0,
    renderLatencyMs: 0,
    neuralBackend: 'GPU',
    videoResolution: { width: 1280, height: 720 }
  });

  // Event Logs
  const [terminalLogs, setTerminalLogs] = useState<TerminalLogEntry[]>([]);

  const addLog = useCallback((tag: TerminalLogEntry['tag'], message: string) => {
    const entry: TerminalLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: formatShortTimestamp(new Date()),
      tag,
      message
    };
    setTerminalLogs(prev => [...prev.slice(-40), entry]);
  }, []);

  // Sync Audio Setting
  useEffect(() => {
    tacticalAudio.setEnabled(config.audioEnabled);
  }, [config.audioEnabled]);

  // Request Webcam Access
  const initWebcam = useCallback(async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1920, min: 1280 },
          height: { ideal: 1080, min: 720 },
          facingMode: 'user'
        },
        audio: false
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await new Promise<void>(resolve => {
          if (!videoRef.current) return resolve();
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().then(() => resolve()).catch(() => resolve());
          };
        });

        const vWidth = videoRef.current.videoWidth || 1280;
        const vHeight = videoRef.current.videoHeight || 720;

        setPerformanceState(prev => ({
          ...prev,
          videoResolution: { width: vWidth, height: vHeight }
        }));

        addLog('SYS', `OPTIC FEED ONLINE [${vWidth}x${vHeight}]`);
      }
    } catch (err: unknown) {
      console.error('Webcam initialization failed:', err);
      const msg = err instanceof Error ? err.message : 'Unknown camera access exception';
      setCameraError(msg);
      addLog('ERR', `CAMERA ACCESS REJECTED: ${msg}`);
    }
  }, [addLog]);

  // Initialize MediaPipe Vision Service & Start Video
  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      try {
        await initWebcam();

        await visionService.initialize(progress => {
          if (mounted) {
            setInitProgress(progress);
          }
        });

        if (mounted) {
          setPerformanceState(prev => ({
            ...prev,
            neuralBackend: visionService.getBackend()
          }));
          setLoading(false);
          tacticalAudio.playBootHum();
          addLog('SYS', `NEURAL ENGINE READY // BACKEND: ${visionService.getBackend()}`);
        }
      } catch (err: unknown) {
        console.error('Bootstrap error:', err);
        const msg = err instanceof Error ? err.message : 'WASM/Model initialization failure';
        setCameraError(msg);
        setLoading(false);
      }
    };

    bootstrap();

    return () => {
      mounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [initWebcam, addLog]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Real-Time 60 FPS Inference Loop
  useEffect(() => {
    if (loading || cameraError) return;

    let animId: number;
    let frameCount = 0;
    let lastFpsUpdate = performance.now();
    let prevFaceDetected = false;
    let prevPinchState = false;

    const loop = () => {
      const now = performance.now();
      const video = videoRef.current;

      if (video && video.readyState >= 2 && video.currentTime > 0) {
        // Run inference
        const res = visionService.detect(video, config.handSkeleton, config.faceTopology);

        setHandResults(res.handResults);
        setFaceResults(res.faceResults);

        // Track FPS and latency
        frameCount++;
        if (now - lastFpsUpdate >= 500) {
          const fps = Math.round((frameCount * 1000) / (now - lastFpsUpdate) * 10) / 10;
          setPerformanceState(prev => ({
            ...prev,
            fps,
            inferenceLatencyMs: res.inferenceDurationMs
          }));
          frameCount = 0;
          lastFpsUpdate = now;
        }

        // Biometric Target Lock Event & Audio Trigger
        const faceNowDetected = !!(res.faceResults?.faceLandmarks && res.faceResults.faceLandmarks.length > 0);
        if (faceNowDetected && !prevFaceDetected) {
          addLog('CV', 'BIOMETRIC LOCK: SUBJECT_BIO_01 (478 PTS)');
          tacticalAudio.playTargetLock();
        } else if (!faceNowDetected && prevFaceDetected) {
          addLog('WARN', 'BIOMETRIC TARGET LOST: REACQUIRING');
        }
        prevFaceDetected = faceNowDetected;

        // Pinch Lock Event & Audio Trigger
        if (res.handResults?.landmarks && res.handResults.landmarks.length > 0) {
          const hand0 = res.handResults.landmarks[0];
          const distNorm = Math.sqrt(
            Math.pow(hand0[4].x - hand0[8].x, 2) + Math.pow(hand0[4].y - hand0[8].y, 2)
          );
          const pinchingNow = distNorm < 0.055;
          if (pinchingNow && !prevPinchState) {
            addLog('TACTICAL', 'PINCH LOCK ENGAGED [TACTICAL SENSOR]');
            tacticalAudio.playPinchLock();
          }
          prevPinchState = pinchingNow;
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [loading, cameraError, config.handSkeleton, config.faceTopology, addLog]);

  // Controls Handlers
  const handleToggleLayer = <K extends keyof HudLayerConfig>(key: K) => {
    setConfig(prev => ({ ...prev, [key]: !prev[key] }));
    addLog('SYS', `LAYER TOGGLED: ${String(key).toUpperCase()} [${!config[key] ? 'ON' : 'OFF'}]`);
  };

  const handleCycleFilter = () => {
    const modes: OpticFilterMode[] = ['TACTICAL', 'RAW', 'NIGHT-VISION', 'MONOCHROME'];
    const nextIdx = (modes.indexOf(config.filterMode) + 1) % modes.length;
    const nextMode = modes[nextIdx];
    setConfig(prev => ({ ...prev, filterMode: nextMode }));
    addLog('TACTICAL', `OPTIC FILTER APPLIED: [${nextMode}]`);
  };

  const handleToggleFullscreen = () => {
    tacticalAudio.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // High-Resolution Snapshot Capture (HUD + Camera composite)
  const handleCaptureFrame = () => {
    const video = videoRef.current;
    const hudCanvas = canvasRef.current;
    if (!video || !hudCanvas) return;

    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = hudCanvas.width;
      offscreen.height = hudCanvas.height;
      const ctx = offscreen.getContext('2d');
      if (!ctx) return;

      // Draw mirrored video stream
      ctx.save();
      ctx.translate(offscreen.width, 0);
      ctx.scale(-1, 1);

      // Apply CSS filter simulation to video capture
      if (config.filterMode === 'TACTICAL') {
        ctx.filter = 'contrast(1.35) brightness(0.85) saturate(0.35) hue-rotate(185deg)';
      } else if (config.filterMode === 'NIGHT-VISION') {
        ctx.filter = 'contrast(1.65) brightness(1.15) saturate(0) sepia(1) hue-rotate(85deg)';
      } else if (config.filterMode === 'MONOCHROME') {
        ctx.filter = 'contrast(1.75) brightness(0.85) grayscale(1)';
      } else {
        ctx.filter = 'none';
      }

      // Draw video with cover fit
      const vScale = Math.max(offscreen.width / video.videoWidth, offscreen.height / video.videoHeight);
      const vW = video.videoWidth * vScale;
      const vH = video.videoHeight * vScale;
      const vX = (offscreen.width - vW) / 2;
      const vY = (offscreen.height - vH) / 2;
      ctx.drawImage(video, vX, vY, vW, vH);
      ctx.restore();

      // Draw HUD canvas layer on top
      ctx.drawImage(hudCanvas, 0, 0);

      // Draw Hard Sci-Fi Watermark & Timestamp
      ctx.font = '14px "JetBrains Mono", monospace';
      ctx.fillStyle = '#00F0FF';
      ctx.fillText(`TAC-AVIONICS // CAPTURE ID: #${Date.now().toString().slice(-6)}`, 24, offscreen.height - 24);
      ctx.fillStyle = '#FFB000';
      ctx.fillText(new Date().toISOString(), offscreen.width - 240, offscreen.height - 24);

      // Trigger instant PNG download
      const dataUrl = offscreen.toDataURL('image/png');
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      a.href = dataUrl;
      a.download = `TAC_SCAN_${timestamp}.png`;
      a.click();

      addLog('SYS', `FRAME CAPTURED: TAC_SCAN_${timestamp}.png`);
    } catch (e) {
      console.error('Frame capture failed:', e);
      addLog('ERR', 'FRAME CAPTURE EXCEPTION');
    }
  };

  const getFilterClass = () => {
    switch (config.filterMode) {
      case 'TACTICAL':
        return 'video-filter-tactical';
      case 'RAW':
        return 'video-filter-raw';
      case 'NIGHT-VISION':
        return 'video-filter-night-vision';
      case 'MONOCHROME':
        return 'video-filter-monochrome';
      default:
        return 'video-filter-tactical';
    }
  };

  return (
    <div style={{
      position: 'relative',
      width: '100vw',
      height: '100vh',
      backgroundColor: '#05080A',
      overflow: 'hidden'
    }}>
      {/* 1. Video Element (Mirrored horizontally) */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className={getFilterClass()}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: 'scaleX(-1)', // Horizontal mirroring
          zIndex: 1,
          backgroundColor: '#05080A'
        }}
      />

      {/* 2. CRT Scanlines & Vignette Overlays */}
      <div className="hud-scanlines" style={{ position: 'absolute', inset: 0, zIndex: 2 }} />
      <div className="hud-vignette" style={{ position: 'absolute', inset: 0, zIndex: 3 }} />
      <div className="hud-radar-beam" style={{ zIndex: 4 }} />

      {/* 3. 60 FPS HTML5 Canvas HUD Overlay */}
      <HudCanvas
        canvasRef={canvasRef}
        videoRef={videoRef}
        handResults={handResults}
        faceResults={faceResults}
        config={config}
        onUpdateKinematics={setActiveHands}
        onUpdateFaceBiometrics={setFaceBiometrics}
        onLog={addLog}
      />

      {/* 4. Top Avionics HUD Header Bar */}
      <TopAvionicsBar performance={performanceState} headYaw={faceBiometrics.headPose.yaw} />

      {/* 5. Minimalist Military Corner Framing Brackets */}
      {config.cornerChrome && <CornerBrackets />}

      {/* 6. Lateral Aerospace Telemetry Scales */}
      {config.telemetryData && (
        <LateralTelemetry hands={activeHands} headPitch={faceBiometrics.headPose.pitch} />
      )}

      {/* 7. Bottom-Left Micro Terminal Event Log */}
      {config.telemetryData && (
        <MicroTerminalLog logs={terminalLogs} onClear={() => setTerminalLogs([])} />
      )}

      {/* 8. Bottom-Right Biometric Target Profile Card */}
      {config.telemetryData && (
        <BiometricTargetCard metrics={faceBiometrics} />
      )}

      {/* 9. Floating Tactical Control Dock */}
      <ControlDock
        config={config}
        onToggleLayer={handleToggleLayer}
        onCycleFilter={handleCycleFilter}
        onCaptureFrame={handleCaptureFrame}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {/* 10. System Loading Screen during WASM / Model Download */}
      {loading && <LoadingScreen progress={initProgress} />}

      {/* 11. Camera Hardware Error / Permission Screen */}
      {cameraError && <CameraErrorScreen error={cameraError} onRetry={initWebcam} />}
    </div>
  );
};

export default App;
