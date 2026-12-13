import React, { useEffect, useState } from 'react';
import type { SystemPerformance } from '../types/hud';
import { formatUtcTime } from '../utils/formatters';
import { Activity, Cpu } from 'lucide-react';

interface TopAvionicsBarProps {
  performance: SystemPerformance;
  headYaw?: number;
}

export const TopAvionicsBar: React.FC<TopAvionicsBarProps> = ({ performance, headYaw = 0 }) => {
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const update = () => {
      setTimeStr(formatUtcTime(new Date()));
    };
    update();
    const interval = setInterval(update, 64);
    return () => clearInterval(interval);
  }, []);

  // Compass Heading tape calculation based on head yaw or fixed aerospace heading
  const currentHeading = Math.round((360 + 45 + headYaw) % 360);
  const headingTickMarks = [-30, -20, -10, 0, 10, 20, 30].map(offset => {
    const deg = (360 + currentHeading + offset) % 360;
    return {
      offset,
      deg,
      label: deg % 30 === 0 ? (deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : `${deg}°`) : '·'
    };
  });

  return (
    <header style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: '46px',
      backgroundColor: 'rgba(5, 8, 10, 0.88)',
      backdropFilter: 'blur(6px)',
      borderBottom: '1px solid rgba(0, 240, 255, 0.3)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 16px',
      zIndex: 50,
      boxShadow: '0 2px 15px rgba(0, 0, 0, 0.7)'
    }}>
      {/* Left: System Title & Callout */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{
            width: '8px',
            height: '8px',
            backgroundColor: '#00F0FF',
            boxShadow: '0 0 6px #00F0FF'
          }} />
          <span style={{
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: '15px',
            fontWeight: 700,
            letterSpacing: '0.12em',
            color: '#00F0FF'
          }}>
            TAC-AVIONICS // KINEMATICS SCANNER
          </span>
        </div>
        <span className="hud-tag hud-tag-cyan" style={{ fontSize: '9px' }}>
          VER 4.28
        </span>
      </div>

      {/* Center: Aerospace Heading Compass Ribbon */}
      <div style={{
        display: 'none',
        flexDirection: 'column',
        alignItems: 'center',
        position: 'absolute',
        left: '50%',
        transform: 'translateX(-50%)',
        userSelect: 'none'
      }} className="desktop-heading-tape">
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '10px',
          color: '#6F8B9C'
        }}>
          {headingTickMarks.map((tick, i) => (
            <span
              key={i}
              style={{
                color: tick.offset === 0 ? '#FFB000' : tick.label !== '·' ? '#D2E7F5' : '#46606E',
                fontWeight: tick.offset === 0 ? 700 : 400,
                fontSize: tick.offset === 0 ? '12px' : '9px',
                minWidth: '22px',
                textAlign: 'center'
              }}
            >
              {tick.label}
            </span>
          ))}
        </div>
        {/* Reticle pointer indicator */}
        <div style={{
          width: 0,
          height: 0,
          borderLeft: '4px solid transparent',
          borderRight: '4px solid transparent',
          borderTop: '5px solid #FFB000',
          marginTop: '1px'
        }} />
      </div>

      {/* Right: Metrics & UTC Monospace Clock */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {/* Neural core status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span className={`hud-tag ${performance.neuralBackend === 'GPU' ? 'hud-tag-green' : 'hud-tag-amber'}`} style={{ gap: '4px' }}>
            <Cpu size={10} />
            CORE: {performance.neuralBackend}
          </span>
          <span className="hud-tag hud-tag-cyan" style={{ gap: '4px' }}>
            <Activity size={10} />
            {performance.fps.toFixed(1)} FPS
          </span>
          <span className="hud-tag hud-tag-slate">
            {performance.inferenceLatencyMs}ms
          </span>
        </div>

        {/* UTC Clock with Milliseconds */}
        <div style={{
          fontSize: '11px',
          letterSpacing: '0.06em',
          color: '#FFB000',
          borderLeft: '1px solid rgba(0, 240, 255, 0.25)',
          paddingLeft: '12px',
          fontVariantNumeric: 'tabular-nums'
        }}>
          {timeStr}
        </div>
      </div>

      <style>{`
        @media (min-width: 900px) {
          .desktop-heading-tape {
            display: flex !important;
          }
        }
      `}</style>
    </header>
  );
};
