import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface CameraErrorScreenProps {
  error: string;
  onRetry: () => void;
}

export const CameraErrorScreen: React.FC<CameraErrorScreenProps> = ({ error, onRetry }) => {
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
      padding: '24px'
    }}>
      {/* Background warning pattern */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `
          repeating-linear-gradient(45deg, rgba(255, 42, 42, 0.03), rgba(255, 42, 42, 0.03) 20px, transparent 20px, transparent 40px)
        `,
        pointerEvents: 'none'
      }} />

      <div style={{
        position: 'relative',
        width: '100%',
        maxWidth: '560px',
        backgroundColor: 'rgba(15, 8, 10, 0.95)',
        border: '1px solid rgba(255, 42, 42, 0.5)',
        boxShadow: '0 0 35px rgba(255, 42, 42, 0.2)',
        padding: '32px',
        clipPath: 'polygon(16px 0%, 100% 0%, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0% 100%, 0% 16px)'
      }}>
        {/* Warning Header */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          borderBottom: '1px solid rgba(255, 42, 42, 0.3)',
          paddingBottom: '16px',
          marginBottom: '20px'
        }}>
          <AlertTriangle color="#FF2A2A" size={28} />
          <div>
            <div style={{
              fontFamily: "'Rajdhani', sans-serif",
              fontSize: '20px',
              fontWeight: 700,
              letterSpacing: '0.15em',
              color: '#FF2A2A'
            }}>
              SYS_ALERT // OPTIC HARDWARE OFFLINE
            </div>
            <div style={{ fontSize: '10px', color: '#FFB000', letterSpacing: '0.1em' }}>
              PROTOCOL INTERRUPTED: CAMERA STREAM UNAVAILABLE
            </div>
          </div>
        </div>

        {/* Error Details */}
        <div style={{
          backgroundColor: 'rgba(255, 42, 42, 0.08)',
          borderLeft: '3px solid #FF2A2A',
          padding: '14px',
          marginBottom: '24px',
          fontSize: '11px',
          color: '#D2E7F5',
          lineHeight: '1.6'
        }}>
          <div style={{ color: '#FF2A2A', fontWeight: 700, marginBottom: '6px' }}>
            [HARDWARE EXCEPTION MESSAGE]:
          </div>
          <div>{error || 'Webcam permission was denied or device was disconnected.'}</div>
        </div>

        {/* Diagnostic Guide */}
        <div style={{
          fontSize: '11px',
          color: '#6F8B9C',
          lineHeight: '1.6',
          marginBottom: '28px'
        }}>
          <div>DIAGNOSTIC PROTOCOL:</div>
          <div>1. Click the camera icon in browser URL bar to grant camera permission.</div>
          <div>2. Ensure no other application (Zoom, OBS, Teams) has exclusive camera lock.</div>
          <div>3. Connect a functional USB/Integrated optic sensor.</div>
        </div>

        {/* Action Button */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            onClick={onRetry}
            className="hud-btn hud-btn-red active"
            style={{
              padding: '10px 20px',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            <RefreshCw size={14} />
            <span>RE-ENGAGE OPTIC SENSOR</span>
          </button>
        </div>
      </div>
    </div>
  );
};
