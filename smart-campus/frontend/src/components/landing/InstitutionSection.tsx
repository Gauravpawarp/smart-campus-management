import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { TiltCard } from '../ui/TiltCard';
import { Reveal } from '../ui/Reveal';

export const InstitutionSection: React.FC = () => {
  const stats = [{ value: '6', label: 'Campus roles' }, { value: '75%', label: 'Attendance threshold' }];

  return (
    <section id="institution" className="cc-section">
      <div className="cc-container cc-split">
        <Reveal className="cc-split__text">
          <span className="cc-eyebrow">Institution Profile</span>
          <h2 className="cc-section-title">Built for institutions operating at high speed.</h2>
          <p className="cc-body-text">
            Smart Campus OS unifies admissions, academics, finance, and campus governance into a clean,
            white-themed management dashboard — every department working off a single source of truth.
          </p>
          <div className="cc-stat-row">
            {stats.map((s) => (
              <div key={s.label} className="cc-stat">
                <strong style={{ color: '#2563eb' }}>{s.value}</strong>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        </Reveal>
        <Reveal delay={120}>
          <TiltCard className="cc-glass cc-institution-panel">
            <ShieldCheck size={32} strokeWidth={1.8} color="#059669" />
            <p style={{ color: '#0f172a', fontWeight: 600 }}>
              Administrators review registrations before new students and faculty can access campus records.
            </p>
          </TiltCard>
        </Reveal>
      </div>
    </section>
  );
};
