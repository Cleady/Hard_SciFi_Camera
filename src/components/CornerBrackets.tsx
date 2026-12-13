import React from 'react';

export const CornerBrackets: React.FC = () => {
  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      zIndex: 20
    }}>
      {/* Top Left Corner */}
      <div style={{
        position: 'absolute',
        top: '56px',
        left: '16px',
        width: '48px',
        height: '48px',
        borderTop: '2px solid rgba(0, 240, 255, 0.7)',
        borderLeft: '2px solid rgba(0, 240, 255, 0.7)'
      }}>
        <div style={{
          position: 'absolute',
          top: '-8px',
          left: '8px',
          fontSize: '8px',
          color: 'rgba(0, 240, 255, 0.7)',
          letterSpacing: '0.1em'
        }}>
          CAM_01 // SEC_01
        </div>
      </div>

      {/* Top Right Corner */}
      <div style={{
        position: 'absolute',
        top: '56px',
        right: '16px',
        width: '48px',
        height: '48px',
        borderTop: '2px solid rgba(0, 240, 255, 0.7)',
        borderRight: '2px solid rgba(0, 240, 255, 0.7)'
      }}>
        <div style={{
          position: 'absolute',
          top: '-8px',
          right: '8px',
          fontSize: '8px',
          color: 'rgba(0, 240, 255, 0.7)',
          letterSpacing: '0.1em'
        }}>
          RANGE // INF
        </div>
      </div>

      {/* Bottom Left Corner */}
      <div style={{
        position: 'absolute',
        bottom: '16px',
        left: '16px',
        width: '48px',
        height: '48px',
        borderBottom: '2px solid rgba(0, 240, 255, 0.7)',
        borderLeft: '2px solid rgba(0, 240, 255, 0.7)'
      }}>
        <div style={{
          position: 'absolute',
          bottom: '-8px',
          left: '8px',
          fontSize: '8px',
          color: 'rgba(0, 240, 255, 0.7)',
          letterSpacing: '0.1em'
        }}>
          LAT: 45.412°N
        </div>
      </div>

      {/* Bottom Right Corner */}
      <div style={{
        position: 'absolute',
        bottom: '16px',
        right: '16px',
        width: '48px',
        height: '48px',
        borderBottom: '2px solid rgba(0, 240, 255, 0.7)',
        borderRight: '2px solid rgba(0, 240, 255, 0.7)'
      }}>
        <div style={{
          position: 'absolute',
          bottom: '-8px',
          right: '8px',
          fontSize: '8px',
          color: 'rgba(0, 240, 255, 0.7)',
          letterSpacing: '0.1em'
        }}>
          LON: 12.338°E
        </div>
      </div>
    </div>
  );
};
