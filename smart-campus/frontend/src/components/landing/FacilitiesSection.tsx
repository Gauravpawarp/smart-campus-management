import React from 'react';
import { TiltCard } from '../ui/TiltCard';
import { Reveal } from '../ui/Reveal';

export const FacilitiesSection: React.FC = () => {
  const items = [
    { title: 'Central Library', desc: 'Curriculum-indexed digital archives & book lending ledger.' },
    { title: 'Advanced Computing Labs', desc: 'High-performance AI, graphics & software engineering labs.' },
    { title: 'On-Campus Hostels', desc: 'Room allocations, occupancy tracking & gate pass records.' },
    { title: 'Campus Auditorium', desc: 'Seminars, placement drives & institutional gatherings.' },
  ];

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
