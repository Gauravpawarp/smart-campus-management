import React from 'react';
import { useAppMode, AppMode } from '../../context/AppModeContext';
import { Zap, Globe, WifiOff } from 'lucide-react';

export const ModeSwitcher: React.FC = () => {
  const { mode, setMode } = useAppMode();

  const modes: { id: AppMode; label: string; icon: any; color: string }[] = [
    { id: 'fast', label: '⚡ Fast Mode', icon: Zap, color: '#2563eb' },
    { id: 'live', label: '🌐 Live Mode', icon: Globe, color: '#059669' },
    { id: 'offline', label: '📱 Mock Mode', icon: WifiOff, color: '#d97706' },
  ];

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '24px',
        padding: '3px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      }}
    >
      {modes.map((m) => {
        const isActive = mode === m.id;
        return (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              padding: '5px 12px',
              borderRadius: '20px',
              border: 'none',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              background: isActive ? '#f1f5f9' : 'transparent',
              color: isActive ? m.color : '#64748b',
              boxShadow: isActive ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              transition: 'all 0.2s ease',
            }}
          >
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
};
