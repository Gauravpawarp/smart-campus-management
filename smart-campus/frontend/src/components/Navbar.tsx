import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, ShieldCheck, Sparkles, Clock } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const updateTimer = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) +
        ' • ' +
        now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      );
    };
    updateTimer();
    const interval = setInterval(updateTimer, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="site-header">
      <div className="inner">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="brand-bubble">
            <img src="/svcet%20rajuri.png" alt="SVCET Rajuri" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ fontSize: 19, fontWeight: 800, margin: 0 }} className="gradient-text">Smart Campus</h1>
              <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: 'rgba(99,102,241,0.12)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.28)', fontWeight: 700 }}>v2.0</span>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>Institutional OS & AI Assistant</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {currentTime && (
            <div className="nav-clock"><Clock size={14} color="var(--accent-cyan)" /><span>{currentTime}</span></div>
          )}

          {user && (
            <div className="user-bar">
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>{user.fullName}</div>
                <div style={{ marginTop: 2 }}><span className={`badge badge-${user.role}`}>{user.role}</span></div>
              </div>

              <button onClick={logout} className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 10, fontSize: 13 }}>
                <LogOut size={15} />
                <span>Exit</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
