import React from 'react';
import type { FaceBiometricMetrics } from '../types/hud';
import { formatDegrees, formatPercent } from '../utils/formatters';
import { ScanFace, Compass, Eye, Activity } from 'lucide-react';

interface BiometricTargetCardProps {
  metrics: FaceBiometricMetrics;
}

export const BiometricTargetCard: React.FC<BiometricTargetCardProps> = ({ metrics }) => {
  return (
    <div
      className="hud-panel hud-chamfer-tl hud-biometric-panel"
      style={{
        position: 'absolute',
        bottom: '24px',
        right: '20px',
        width: '320px',
        zIndex: 40,
        display: 'flex',
        flexDirection: 'column',
        padding: '10px 12px'
      }}
    >
      {/* Title Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid rgba(0, 240, 255, 0.25)',
        paddingBottom: '6px',
        marginBottom: '10px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <ScanFace size={13} color={metrics.detected ? '#00FF88' : '#FFB000'} />
          <span style={{
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: metrics.detected ? '#00FF88' : '#FFB000'
          }}>
            BIOMETRIC TELEMETRY
          </span>
        </div>

        <span className={`hud-tag ${metrics.detected ? 'hud-tag-green' : 'hud-tag-amber'}`}>
          {metrics.detected ? 'TARGET LOCK' : 'SCANNING'}
        </span>
      </div>

      {metrics.detected ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '10px' }}>
          {/* Target ID and Classification */}
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6F8B9C' }}>
            <span>DESIGNATION:</span>
            <span style={{ color: '#00F0FF', fontWeight: 600 }}>{metrics.targetId}</span>
          </div>

          {/* Head Pose Euler Angles */}
          <div style={{
            border: '1px solid rgba(0, 240, 255, 0.2)',
            backgroundColor: 'rgba(5, 8, 10, 0.6)',
            padding: '6px 8px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#FFB000', marginBottom: '4px', fontWeight: 600 }}>
              <Compass size={11} />
              <span>HEAD ATTITUDE (EULER)</span>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', textAlign: 'center' }}>
              <div>
                <div style={{ color: '#567280', fontSize: '8.5px' }}>PITCH</div>
                <div style={{ color: '#D2E7F5', fontWeight: 600 }}>{formatDegrees(metrics.headPose.pitch)}</div>
              </div>
              <div>
                <div style={{ color: '#567280', fontSize: '8.5px' }}>YAW</div>
                <div style={{ color: '#D2E7F5', fontWeight: 600 }}>{formatDegrees(metrics.headPose.yaw)}</div>
              </div>
              <div>
                <div style={{ color: '#567280', fontSize: '8.5px' }}>ROLL</div>
                <div style={{ color: '#D2E7F5', fontWeight: 600 }}>{formatDegrees(metrics.headPose.roll)}</div>
              </div>
            </div>
          </div>

          {/* Ocular & Gaze Telemetry */}
          <div style={{
            border: '1px solid rgba(0, 240, 255, 0.2)',
            backgroundColor: 'rgba(5, 8, 10, 0.6)',
            padding: '6px 8px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#00F0FF', fontWeight: 600 }}>
                <Eye size={11} />
                <span>OCULAR GAZE</span>
              </div>
              <span className="hud-tag hud-tag-cyan" style={{ fontSize: '8px' }}>
                {metrics.gazeState}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '9px', color: '#6F8B9C' }}>
              <span>L-BLINK: {formatPercent(metrics.eyeBlinkLeft)}</span>
              <span>R-BLINK: {formatPercent(metrics.eyeBlinkRight)}</span>
            </div>
          </div>

          {/* Jaw Aperture Bar */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px', fontSize: '9px' }}>
              <span style={{ color: '#6F8B9C' }}>JAW APERTURE:</span>
              <span style={{ color: '#00F0FF', fontWeight: 600 }}>{formatPercent(metrics.jawAperture)}</span>
            </div>
            <div style={{
              width: '100%',
              height: '4px',
              backgroundColor: 'rgba(0, 240, 255, 0.1)',
              overflow: 'hidden'
            }}>
              <div style={{
                width: `${Math.min(100, Math.max(0, metrics.jawAperture))}%`,
                height: '100%',
                backgroundColor: metrics.jawAperture > 40 ? '#FFB000' : '#00F0FF',
                transition: 'width 0.1s ease-out'
              }} />
            </div>
          </div>
        </div>
      ) : (
        <div style={{
          padding: '16px 0',
          textAlign: 'center',
          color: '#46606E',
          fontSize: '10px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px'
        }}>
          <Activity size={18} color="#FFB000" style={{ animation: 'spinReticle 4s linear infinite' }} />
          <span>STANDBY: ALIGN BIOMETRIC SUBJECT IN RETICLE</span>
        </div>
      )}
    </div>
  );
};
