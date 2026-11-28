import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, BookOpen, Clock, Users, Sparkles } from 'lucide-react';
import { useSiteConfig } from '../../context/SiteConfigContext';

export const HeroSection: React.FC = () => {
  const navigate = useNavigate();
  const { siteConfig } = useSiteConfig();

  return (
    <section id="top" style={{ background: '#ffffff', padding: '120px 24px 70px', position: 'relative', overflow: 'hidden' }}>
      <div className="cc-container">
        <div style={{ maxWidth: '840px', margin: '0 auto', textAlign: 'center' }}>
          {/* Eyebrow badge */}
          {siteConfig.heroBadgeText && <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 16px',
              borderRadius: '30px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: siteConfig.primaryColor,
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.04em',
              marginBottom: '20px',
            }}
          >
            <Sparkles size={14} color={siteConfig.primaryColor} />
            <span>{siteConfig.heroBadgeText}</span>
          </div>}

          {/* Hero Title */}
          <h1
            style={{
              fontSize: 'clamp(2.4rem, 5vw, 4rem)',
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: '-0.03em',
              color: '#0f172a',
              marginBottom: '24px',
            }}
          >
            {siteConfig.heroTitleMain} <br />
            <span style={{ color: siteConfig.primaryColor }}>{siteConfig.heroTitleHighlight}</span>
          </h1>

          {/* Purpose Statement */}
          <p
            style={{
              fontSize: '17px',
              color: '#475569',
              lineHeight: 1.6,
              maxWidth: '680px',
              margin: '0 auto 36px',
            }}
          >
            {siteConfig.heroSubtitle}
          </p>

          {/* CTA Action */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '48px' }}>
            <button
              className="btn-primary"
              onClick={() => navigate('/login')}
              style={{
                padding: '14px 32px',
                fontSize: '15px',
                fontWeight: '700',
                borderRadius: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 14px -2px rgba(37, 99, 235, 0.35)',
              }}
            >
              Sign In to Portal <ArrowRight size={18} />
            </button>
          </div>

          {/* Quick Metrics Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '16px',
              padding: '24px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a' }}>All-in-One</div>
              <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>Integrated Modules</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#2563eb' }}>Real-Time</div>
              <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>Attendance Sync</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#059669' }}>Secure</div>
              <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>Role Governance</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#7c3aed' }}>Online</div>
              <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, marginTop: '2px' }}>Campus Services</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
