import React from 'react';
import { BookOpen, Calendar, CreditCard } from 'lucide-react';
import { TiltCard } from '../ui/TiltCard';
import { Reveal } from '../ui/Reveal';

export const AcademicsSection: React.FC = () => {
  const cards = [
    { icon: BookOpen, title: 'Adaptive Curriculum', desc: 'Course management & syllabi tracking across departments.' },
    { icon: Calendar, title: 'Smart Scheduling', desc: 'Conflict-free timetables generated instantly for faculty & students.' },
    { icon: CreditCard, title: 'Unified Fee Ledger', desc: 'Fee status, online payments, and receipt generation.' },
  ];

  return (
    <section id="academics" className="cc-section" style={{ background: '#f8fafc' }}>
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">Academics & Operations</span>
          <h2 className="cc-section-title">Academic excellence, organized cleanly.</h2>
        </Reveal>
        <div className="cc-academics-grid">
          {cards.map(({ icon: Icon, title, desc }, i) => (
            <Reveal key={title} delay={i * 100}>
              <TiltCard className="cc-glass cc-academics-card">
                <div className="cc-icon-badge" style={{ background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                  <Icon size={20} strokeWidth={1.8} color="#2563eb" />
                </div>
                <h3 style={{ color: '#0f172a', fontWeight: 700 }}>{title}</h3>
                <p>{desc}</p>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
