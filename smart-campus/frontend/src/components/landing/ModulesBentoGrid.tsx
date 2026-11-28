import React from 'react';
import { BookOpen, UserCheck, CreditCard, Bot, Home, ShieldCheck, Layers } from 'lucide-react';
import { TiltCard } from '../ui/TiltCard';
import { Reveal } from '../ui/Reveal';
import { useSiteConfig } from '../../context/SiteConfigContext';

const iconMap: Record<string, React.FC<any>> = {
  academics: BookOpen,
  attendance: UserCheck,
  fees: CreditCard,
  ai: Bot,
  campus: Home,
  security: ShieldCheck,
};

export const ModulesBentoGrid: React.FC = () => {
  const { siteConfig } = useSiteConfig();

  return (
    <section id="modules" className="cc-section">
      <div className="cc-container">
        <Reveal>
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            <span className="cc-eyebrow cc-eyebrow--center">Core System Modules</span>
            <h2 className="cc-section-title">Everything Needed to Run a Smart Institution</h2>
            <p style={{ color: '#64748b', fontSize: '15px', maxWidth: '600px', margin: '8px auto 0' }}>
              Designed to eliminate administrative silos and unite all departments on a single clean interface.
            </p>
          </div>
        </Reveal>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '20px' }}>
          {siteConfig.modules
            .filter((m) => m.enabled !== false && m.id !== 'ai')
            .map((m, i) => {
            const Icon = iconMap[m.id] || Layers;
            return (
              <Reveal key={m.id || m.title} delay={i * 60}>
                <TiltCard className="cc-glass" style={{ padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', background: '#ffffff' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div className="cc-icon-badge" style={{ background: '#eff6ff', border: '1px solid #bfdbfe' }}>
                      <Icon size={20} strokeWidth={1.8} color={siteConfig.primaryColor} />
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: siteConfig.primaryColor,
                        background: '#eff6ff',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        border: '1px solid #bfdbfe',
                      }}
                    >
                      {m.tag}
                    </span>
                  </div>
                  <h3 style={{ color: '#0f172a', fontWeight: 700, fontSize: '17px', marginBottom: '8px' }}>{m.title}</h3>
                  <p style={{ color: '#64748b', fontSize: '14px', lineHeight: 1.5, margin: 0 }}>{m.desc}</p>
                </TiltCard>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};
