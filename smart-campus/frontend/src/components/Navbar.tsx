import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { LogOut, ShieldCheck, Sparkles, Clock, Cpu, Sliders } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { siteConfig } = useSiteConfig();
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
        <Link to="/landing" style={{ display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none' }}>
          <div className="brand-bubble">
            {siteConfig.logoUrl ? (
              <img src={siteConfig.logoUrl} alt={siteConfig.systemName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            ) : (
              <Cpu size={22} color={siteConfig.primaryColor} />
            )}
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h1 style={{ fontSize: 19, fontWeight: 800, margin: 0, color: siteConfig.primaryColor }}>{siteConfig.systemName || 'Smart Campus'}</h1>
            </div>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0 }}>{siteConfig.systemTagline || 'Institutional Operations OS'}</p>
          </div>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {currentTime && (
            <div className="nav-clock"><Clock size={14} color="var(--primary)" /><span>{currentTime}</span></div>
          )}

          {user && (
            <div className="user-bar">
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    borderRadius: 10,
                    fontSize: 13,
                    fontWeight: 700,
                    background: '#eff6ff',
                    color: siteConfig.primaryColor,
                    border: '1px solid #bfdbfe',
                    textDecoration: 'none',
                  }}
                >
                  <Sliders size={14} />
                  <span>Admin Portal</span>
                </Link>
              )}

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
