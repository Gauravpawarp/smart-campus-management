import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cpu, ArrowRight, Menu, X } from 'lucide-react';
import { useSiteConfig } from '../../context/SiteConfigContext';

export const NavbarSection: React.FC = () => {
  const navigate = useNavigate();
  const { siteConfig } = useSiteConfig();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { href: '#overview', label: 'Overview' },
    { href: '#modules', label: 'Modules' },
    { href: '#attendance', label: 'Attendance' },
  ].filter(link => link.href !== '#attendance' || siteConfig.modules.some(m => m.id === 'attendance' && m.enabled));

  return (
    <header className={`cc-nav ${scrolled ? 'cc-nav--scrolled' : ''}`}>
      <div className="cc-nav__inner">
        <a href="#top" className="cc-nav__brand" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          {siteConfig.logoUrl ? (
            <img src={siteConfig.logoUrl} alt={siteConfig.systemName} style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
          ) : (
            <Cpu size={20} color={siteConfig.primaryColor} strokeWidth={2} />
          )}
          <span style={{ fontWeight: 800, color: '#0f172a' }}>{(siteConfig.systemName || 'Smart Campus').toUpperCase()}</span>
        </a>

        <nav className="cc-nav__links">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="cc-nav__link">
              {l.label}
            </a>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            className="btn-primary"
            onClick={() => navigate('/admin')}
            style={{ padding: '8px 18px', fontSize: '13px', borderRadius: '10px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            Create Institute <ArrowRight size={14} />
          </button>
        </div>

        <button
          className="cc-nav__burger"
          aria-label="Toggle navigation"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="cc-nav__mobile">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <button
            className="btn-primary"
            onClick={() => {
              setOpen(false);
              navigate('/admin');
            }}
            style={{ padding: '10px 20px', fontSize: '14px', borderRadius: '10px', marginTop: '8px' }}
          >
            Create Institute
          </button>
        </div>
      )}
    </header>
  );
};
