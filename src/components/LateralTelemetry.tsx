import React from 'react';
import type { KinematicMetrics } from '../types/hud';
import { formatDegrees } from '../utils/formatters';

interface LateralTelemetryProps {
  hands: KinematicMetrics[];
  headPitch?: number;
}

export const LateralTelemetry: React.FC<LateralTelemetryProps> = ({ hands, headPitch = 0 }) => {
  const primaryHand = hands[0];

  return (
    <>
      {/* Left Lateral Ladder: Kinematics & Attitude Pitch Scale */}
      <div style={{
        position: 'absolute',
        left: '20px',
        top: '120px',
        bottom: '200px',
        width: '60px',
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        zIndex: 30,
        opacity: 0.85
      }} className="desktop-lateral-telemetry">
        {/* Top Header */}
        <div style={{ fontSize: '8px', color: '#00F0FF', letterSpacing: '0.1em' }}>
          PITCH {formatDegrees(headPitch)}
        </div>

        {/* Pitch Ladder Ticks */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          borderLeft: '1px solid rgba(0, 240, 255, 0.3)',
          paddingLeft: '6px'
        }}>
          {[-20, -10, 0, 10, 20].map(deg => {
            const isZero = deg === 0;
            return (
              <div key={deg} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div style={{
                  width: isZero ? '14px' : '8px',
                  height: '1px',
                  backgroundColor: isZero ? '#FFB000' : 'rgba(0, 240, 255, 0.4)'
                }} />
                <span style={{
                  fontSize: '8px',
                  color: isZero ? '#FFB000' : '#46606E',
                  fontVariantNumeric: 'tabular-nums'
                }}>
                  {deg > 0 ? `+${deg}` : deg}
                </span>
              </div>
            );
          })}
        </div>

        {/* Hand Kinematic Micro Status */}
        {primaryHand && (
          <div style={{
            fontSize: '8px',
            color: '#6F8B9C',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px'
          }}>
            <div style={{ color: '#00F0FF' }}>{primaryHand.handedness}</div>
            <div>PINCH: {primaryHand.pinchDistanceMm}mm</div>
            <div>FLEX: {primaryHand.indexFlexionDeg}°</div>
          </div>
        )}
      </div>

      {/* Right Lateral Ladder: Sensor Sensitivity & Optic Metrics */}
      <div style={{
        position: 'absolute',
        right: '20px',
        top: '120px',
        bottom: '200px',
        width: '60px',
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        zIndex: 30,
        opacity: 0.85
      }} className="desktop-lateral-telemetry">
        <div style={{ fontSize: '8px', color: '#00F0FF', letterSpacing: '0.1em' }}>
          SPEC / FLIR
        </div>

        {/* Right Scale Ticks */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          borderRight: '1px solid rgba(0, 240, 255, 0.3)',
          paddingRight: '6px',
          alignItems: 'flex-end'
        }}>
          {[1.0, 0.8, 0.6, 0.4, 0.2].map(val => (
            <div key={val} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '8px', color: '#46606E' }}>
                {val.toFixed(1)}
              </span>
              <div style={{
                width: val === 1.0 ? '14px' : '8px',
                height: '1px',
                backgroundColor: 'rgba(0, 240, 255, 0.4)'
              }} />
            </div>
          ))}
        </div>

        <div style={{
          fontSize: '8px',
          color: '#6F8B9C',
          textAlign: 'right',
          display: 'flex',
          flexDirection: 'column',
          gap: '3px'
        }}>
          <div style={{ color: '#00FF88' }}>IR-LOCK</div>
          <div>FOV: 78°</div>
          <div>ISO: 400</div>
        </div>
      </div>

      <style>{`
        @media (max-width: 820px) {
          .desktop-lateral-telemetry {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
};
