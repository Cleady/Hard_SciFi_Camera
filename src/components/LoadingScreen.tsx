import React from 'react';
import type { VisionInitProgress } from '../services/visionService';

interface LoadingScreenProps {
  progress: VisionInitProgress;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ progress }) => {
  const percent = Math.min(100, Math.round((progress.step / progress.totalSteps) * 100));

  const bootLogs = [
    { text: 'BIOS CHECK: HARD_SCIFI_NEURAL_KERNEL v4.28', status: 'OK' },
    { text: 'HARDWARE: WEBCAM SENSOR SUBSYSTEM ENGAGED', status: 'OK' },
    { text: 'GPU ACCELERATION: WEBGL2 / TENSORFLOW DELEGATE', status: 'ACTIVE' },
    { text: 'MEDIAPIPE WASM: BUFFER INITIALIZATION', status: progress.step >= 1 ? 'LOADED' : 'PENDING' },
    { text: 'HAND_LANDMARKER TENSOR (21 BONE KINEMATICS)', status: progress.step >= 2 ? 'COMPILED' : 'LOADING' },
    { text: 'FACE_LANDMARKER TENSOR (478 TOPOLOGY MESH)', status: progress.step >= 3 ? 'COMPILED' : 'LOADING' },
    { text: 'OPTIC FEED PIPELINE: SYNC 60 FPS', status: progress.step >= 4 ? 'ONLINE' : 'STANDBY' }
  ];

  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      backgroundColor: '#05080A',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '24px',
      overflow: 'hidden'
    }}>
      {/* Background Grid Pattern */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `
          linear-gradient(rgba(0, 240, 255, 0.05) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0, 240, 255, 0.05) 1px, transparent 1px)
        `,
        backgroundSize: '40px 40px',
        pointerEvents: 'none'
      }} />

      {/* Main Terminal Frame */}
      <div style={{
        position: 'relative',
        width: '100%',
        maxWidth: '680px',
        backgroundColor: 'rgba(10, 16, 22, 0.94)',
        border: '1px solid rgba(0, 240, 255, 0.4)',
        boxShadow: '0 0 40px rgba(0, 240, 255, 0.15)',
        padding: '32px',
        clipPath: 'polygon(16px 0%, 100% 0%, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0% 100%, 0% 16px)'
      }}>
        {/* Header Bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid rgba(0, 240, 255, 0.25)',
          paddingBottom: '14px',
          marginBottom: '20px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '10px',
              height: '10px',
              backgroundColor: '#00F0FF',
              boxShadow: '0 0 8px #00F0FF',
              animation: 'pulseAlarm 1s infinite alternate'
            }} />
            <span style={{
              fontFamily: "'Rajdhani', sans-serif",
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '0.15em',
              color: '#00F0FF'
            }}>
              SYSTEM BOOT // NEURAL INITIALIZATION
            </span>
          </div>
          <span style={{
            fontSize: '11px',
            color: '#FFB000',
            letterSpacing: '0.1em'
          }}>
            [SEC_LEVEL: ALPHA]
          </span>
        </div>

        {/* Diagnostic Logs */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginBottom: '24px',
          fontSize: '11px',
          lineHeight: '1.5'
        }}>
          {bootLogs.map((log, index) => (
            <div
              key={index}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                color: log.status === 'OK' || log.status === 'ACTIVE' || log.status === 'LOADED' || log.status === 'COMPILED' || log.status === 'ONLINE'
                  ? '#D2E7F5'
                  : '#6F8B9C'
              }}
            >
              <span>{`> [${String(index + 1).padStart(2, '0')}] ${log.text}`}</span>
              <span style={{
                color: log.status === 'ONLINE' || log.status === 'COMPILED' || log.status === 'LOADED'
                  ? '#00FF88'
                  : log.status === 'LOADING'
                  ? '#FFB000'
                  : '#567280',
                fontWeight: 600
              }}>
                [{log.status}]
              </span>
            </div>
          ))}
        </div>

        {/* Current Stage Message */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: '8px',
          fontSize: '12px'
        }}>
          <span style={{ color: '#00F0FF', fontWeight: 600 }}>
            {progress.message || 'LOADING VISION MODELS...'}
          </span>
          <span style={{ color: '#FFB000', fontSize: '14px', fontWeight: 700 }}>
            {percent}%
          </span>
        </div>

        {/* Progress Bar Container */}
        <div style={{
          width: '100%',
          height: '6px',
          backgroundColor: 'rgba(0, 240, 255, 0.1)',
          border: '1px solid rgba(0, 240, 255, 0.3)',
          overflow: 'hidden',
          position: 'relative'
        }}>
          <div style={{
            width: `${percent}%`,
            height: '100%',
            backgroundColor: '#00F0FF',
            boxShadow: '0 0 10px #00F0FF',
            transition: 'width 0.25s ease-out'
          }} />
        </div>

        {/* Footnote */}
        <div style={{
          marginTop: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '10px',
          color: '#567280'
        }}>
          <span>GPU WEBGL DELEGATE: AUTO</span>
          <span>EST. LATENCY: ~12ms</span>
          <span>FPS TARGET: 60</span>
        </div>
      </div>
    </div>
  );
};
