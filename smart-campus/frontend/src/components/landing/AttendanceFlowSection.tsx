import React from 'react';
import { Radio, ScanLine, Cpu, Database } from 'lucide-react';
import { Reveal } from '../ui/Reveal';

export const AttendanceFlowSection: React.FC = () => {
  const stages = [
    { icon: Radio, label: 'RFID / Biometric Tag' },
    { icon: ScanLine, label: 'Gate Reader' },
    { icon: Cpu, label: 'Smart Campus Core' },
    { icon: Database, label: 'Live Attendance Log' },
  ];

  return (
    <section id="attendance" className="cc-section">
      <div className="cc-container">
        <Reveal>
          <span className="cc-eyebrow cc-eyebrow--center">Smart Attendance Pipeline</span>
          <h2 className="cc-section-title">Instant RFID scan to database sync.</h2>
        </Reveal>

        <Reveal delay={100} className="cc-flow">
          <svg
            className="cc-flow__svg"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <line x1="60" y1="60" x2="1140" y2="60" className="cc-flow__rail" />
            <line x1="60" y1="60" x2="1140" y2="60" className="cc-flow__laser" />
            <circle r="5" className="cc-flow__pulse">
              <animateMotion dur="3.2s" repeatCount="indefinite" path="M60,60 L1140,60" />
            </circle>
          </svg>

          <div className="cc-flow__stages">
            {stages.map(({ icon: Icon, label }) => (
              <div key={label} className="cc-flow__stage">
                <div className="cc-icon-badge" style={{ background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                  <Icon size={20} strokeWidth={1.8} color="#2563eb" />
                </div>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{label}</span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
};
