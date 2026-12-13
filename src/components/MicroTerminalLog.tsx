import React, { useRef, useEffect } from 'react';
import type { TerminalLogEntry } from '../types/hud';
import { Terminal, Trash2 } from 'lucide-react';

interface MicroTerminalLogProps {
  logs: TerminalLogEntry[];
  onClear: () => void;
}

export const MicroTerminalLog: React.FC<MicroTerminalLogProps> = ({ logs, onClear }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs]);

  const getTagClass = (tag: TerminalLogEntry['tag']) => {
    switch (tag) {
      case 'SYS':
        return 'hud-tag-cyan';
      case 'CV':
        return 'hud-tag-amber';
      case 'BIO':
        return 'hud-tag-green';
      case 'GESTURE':
        return 'hud-tag-amber';
      case 'HOLO':
        return 'hud-tag-pink';
      case 'TACTICAL':
        return 'hud-tag-cyan';
      case 'WARN':
      case 'ERR':
        return 'hud-tag-red';
      default:
        return 'hud-tag-slate';
    }
  };

  return (
    <div
      className="hud-panel hud-chamfer-tr hud-terminal-panel"
      style={{
        position: 'absolute',
        bottom: '24px',
        left: '20px',
        width: '340px',
        height: '160px',
        zIndex: 40,
        display: 'flex',
        flexDirection: 'column',
        padding: '8px 10px'
      }}
    >
      {/* Terminal Title Bar */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid rgba(0, 240, 255, 0.25)',
        paddingBottom: '5px',
        marginBottom: '6px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Terminal size={12} color="#00F0FF" />
          <span style={{
            fontSize: '10px',
            fontWeight: 700,
            letterSpacing: '0.1em',
            color: '#00F0FF'
          }}>
            SYSTEM EVENT LOG // TTY_0
          </span>
        </div>

        <button
          onClick={onClear}
          title="Clear Event Log"
          style={{
            background: 'none',
            border: 'none',
            color: '#567280',
            cursor: 'pointer',
            padding: '2px',
            display: 'flex',
            alignItems: 'center'
          }}
          onMouseEnter={e => (e.currentTarget.style.color = '#FF2A2A')}
          onMouseLeave={e => (e.currentTarget.style.color = '#567280')}
        >
          <Trash2 size={11} />
        </button>
      </div>

      {/* Log Entries Container */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          fontSize: '9.5px',
          lineHeight: '1.4',
          fontFamily: "'JetBrains Mono', monospace"
        }}
      >
        {logs.length === 0 ? (
          <div style={{ color: '#46606E', fontStyle: 'italic', padding: '6px 0' }}>
            AWAITING TELEMETRY STREAMS...
          </div>
        ) : (
          logs.map(log => (
            <div
              key={log.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px',
                wordBreak: 'break-word'
              }}
            >
              <span style={{ color: '#567280', flexShrink: 0, fontSize: '9px' }}>
                {log.timestamp}
              </span>
              <span className={`hud-tag ${getTagClass(log.tag)}`} style={{ fontSize: '8px', padding: '0 3px', flexShrink: 0 }}>
                {log.tag}
              </span>
              <span style={{ color: log.tag === 'WARN' || log.tag === 'ERR' ? '#FF2A2A' : '#D2E7F5' }}>
                {log.message}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
