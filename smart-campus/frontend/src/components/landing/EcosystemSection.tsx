import React from 'react';
import { Wifi, Database, Calendar, Globe } from 'lucide-react';
import { TiltCard } from '../ui/TiltCard';
import { Reveal } from '../ui/Reveal';

export const EcosystemSection: React.FC = () => {
  const nodes = [
    { icon: Wifi, label: 'IoT Mesh & RFID' },
    { icon: Database, label: 'Unified Records' },
    { icon: Calendar, label: 'Academic Scheduling' },
    { icon: Globe, label: 'Institutional Portal' },
  ];

  return (
    <section id="ecosystem" className="cc-section" style={{ background: '#f8fafc' }}>
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">Ecosystem</span>
          <h2 className="cc-section-title">Every system on campus, seamlessly synchronized.</h2>
        </Reveal>
        <div className="cc-ecosystem-grid">
          {nodes.map(({ icon: Icon, label }, i) => (
            <Reveal key={label} delay={i * 80}>
              <TiltCard className="cc-glass cc-ecosystem-node">
                <Icon size={24} strokeWidth={1.8} color="#2563eb" />
                <span style={{ fontWeight: 700, color: '#0f172a' }}>{label}</span>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
