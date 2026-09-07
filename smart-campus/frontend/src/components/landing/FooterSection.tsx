import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Reveal } from '../ui/Reveal';
import { useSiteConfig } from '../../context/SiteConfigContext';

export const FooterSection: React.FC = () => {
  const navigate = useNavigate();
  const { siteConfig } = useSiteConfig();

  return (
    <>
      <section className="cc-section cc-cta" style={{ background: '#ffffff' }}>
        <Reveal className="cc-container cc-cta__inner cc-glass">
          <h2 className="cc-section-title">Ready to streamline campus operations?</h2>
          <p className="cc-body-text">
            Access the institutional portal now to manage academics, attendance, fees, and AI services.
          </p>
          <button className="btn-primary" onClick={() => navigate('/login')} style={{ padding: '14px 28px', fontSize: '15px' }}>
            Go to Portal Login <ArrowRight size={16} />
          </button>
        </Reveal>
      </section>

      <footer className="cc-footer" style={{ background: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
        <div className="cc-container cc-footer__inner">
          <span style={{ fontWeight: 600, color: '#475569' }}>© {new Date().getFullYear()} {siteConfig.systemName}</span>
          <div className="cc-footer__links">
            <a href="#overview">Overview</a>
            <a href="#modules">Modules</a>
            <a href="#ai">AI Assistant</a>
            <a href="/admin" style={{ color: siteConfig.primaryColor, fontWeight: 700 }}>Admin Portal</a>
          </div>
        </div>
      </footer>
    </>
  );
};
