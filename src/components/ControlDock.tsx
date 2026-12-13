import React from 'react';
import type { HudLayerConfig } from '../types/hud';
import {
  Hand,
  ScanFace,
  Share2,
  Aperture,
  Activity,
  Sliders,
  Camera,
  Volume2,
  VolumeX,
  Maximize,
  Minimize
} from 'lucide-react';
import { tacticalAudio } from '../utils/audioSynthesizer';

interface ControlDockProps {
  config: HudLayerConfig;
  onToggleLayer: <K extends keyof HudLayerConfig>(key: K) => void;
  onCycleFilter: () => void;
  onCaptureFrame: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  config,
  onToggleLayer,
  onCycleFilter,
  onCaptureFrame,
  isFullscreen,
  onToggleFullscreen
}) => {
  const handleToggle = (key: keyof HudLayerConfig) => {
    tacticalAudio.playClick();
    onToggleLayer(key);
  };

  const handleFilterClick = () => {
    tacticalAudio.playClick();
    onCycleFilter();
  };

  const handleCaptureClick = () => {
    tacticalAudio.playShutter();
    onCaptureFrame();
  };

  return (
    <nav
      className="hud-panel hud-chamfer-both"
      style={{
        position: 'absolute',
        bottom: '24px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        maxWidth: '95vw',
        overflowX: 'auto'
      }}
    >
      {/* Hand Skeleton Layer Toggle */}
      <button
        onClick={() => handleToggle('handSkeleton')}
        className={`hud-btn ${config.handSkeleton ? 'active' : ''}`}
        title="Toggle Hand Skeletal Kinematics"
      >
        <Hand size={13} />
        <span>HANDS [{config.handSkeleton ? 'ON' : 'OFF'}]</span>
      </button>

      {/* Holographic Optical Lens Toggle */}
      <button
        onClick={() => handleToggle('holoLens')}
        className={`hud-btn ${config.holoLens ? 'active' : ''}`}
        title="Toggle Holographic Optical Lens (Fist -> Open Palm Trigger)"
        style={config.holoLens ? { borderColor: '#FF4D94', color: '#FF4D94', background: 'rgba(255, 77, 148, 0.18)' } : {}}
      >
        <Aperture size={13} />
        <span>HOLO LENS [{config.holoLens ? 'ON' : 'OFF'}]</span>
      </button>

      {/* Face Topology Layer Toggle */}
      <button
        onClick={() => handleToggle('faceTopology')}
        className={`hud-btn ${config.faceTopology ? 'active' : ''}`}
        title="Toggle Facial Biometric Topology"
      >
        <ScanFace size={13} />
        <span>FACE [{config.faceTopology ? 'ON' : 'OFF'}]</span>
      </button>

      {/* Facial Vector Graph Toggle */}
      <button
        onClick={() => handleToggle('vectorGraph')}
        className={`hud-btn ${config.vectorGraph ? 'active' : ''}`}
        title="Toggle Facial Biometric Vector Graph (Geometric Plexus & Traveling Data Pulses)"
      >
        <Share2 size={13} />
        <span>VEC GRAPH [{config.vectorGraph ? 'ON' : 'OFF'}]</span>
      </button>

      {/* Telemetry Data Toggle */}
      <button
        onClick={() => handleToggle('telemetryData')}
        className={`hud-btn hud-btn-amber ${config.telemetryData ? 'active' : ''}`}
        title="Toggle Telemetry Callouts & Panels"
      >
        <Activity size={13} />
        <span>DATA [{config.telemetryData ? 'ON' : 'OFF'}]</span>
      </button>

      {/* Optic Filter Cycle */}
      <button
        onClick={handleFilterClick}
        className="hud-btn"
        title="Cycle Optical Feed Filter (Tactical / Raw / Night-Vision / Monochrome)"
        style={{ borderColor: '#FFB000', color: '#FFB000' }}
      >
        <Sliders size={13} />
        <span>OPTIC: {config.filterMode}</span>
      </button>

      {/* Divider */}
      <div style={{ width: '1px', height: '18px', backgroundColor: 'rgba(0, 240, 255, 0.3)', margin: '0 4px' }} />

      {/* Audio SFX Toggle */}
      <button
        onClick={() => handleToggle('audioEnabled')}
        className={`hud-btn ${config.audioEnabled ? 'active' : ''}`}
        title="Toggle Tactical Audio Feedback"
      >
        {config.audioEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
      </button>

      {/* Capture Frame Snapshot */}
      <button
        onClick={handleCaptureClick}
        className="hud-btn hud-btn-red active"
        title="Capture High-Res HUD Snapshot"
        style={{ fontWeight: 700 }}
      >
        <Camera size={13} />
        <span>CAPTURE</span>
      </button>

      {/* Fullscreen Toggle */}
      <button
        onClick={onToggleFullscreen}
        className="hud-btn"
        title="Toggle Fullscreen Mode"
      >
        {isFullscreen ? <Minimize size={13} /> : <Maximize size={13} />}
      </button>
    </nav>
  );
};
