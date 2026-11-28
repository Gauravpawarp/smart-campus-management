import React from 'react';
import { TiltCard } from '../ui/TiltCard';
import { Reveal } from '../ui/Reveal';

import { useSiteConfig } from '../../context/SiteConfigContext';

export const FacilitiesSection: React.FC = () => {
  const { siteConfig } = useSiteConfig();
  const items = [
    { id: 'library', title: 'Central Library', desc: 'Catalogue, book loans and returns.' },
    { id: 'hostel', title: 'On-Campus Hostels', desc: 'Room inventory, capacity and student allocations.' },
  ].filter(item => siteConfig.modules.some(m => m.id === item.id && m.enabled));

  return (
    <section id="facilities" className="cc-section" style={{ background: '#f8fafc' }}>
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">Campus Facilities</span>
          <h2 className="cc-section-title">Physical infrastructure, digitally managed.</h2>
        </Reveal>
        <div className="cc-facilities-grid">
          {items.map((f, i) => (
            <Reveal key={f.title} delay={i * 80}>
              <TiltCard className="cc-glass cc-facility-card">
                <h3 style={{ color: '#0f172a', fontWeight: 700 }}>{f.title}</h3>
                <p>{f.desc}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
