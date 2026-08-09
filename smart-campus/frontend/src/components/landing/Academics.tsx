import React from 'react';
import '../../pages/LandingPage.css';

const Academics: React.FC = () => {
  const programs = [
    'Computer Engineering',
    'Artificial Intelligence & Data Science',
    'Artificial Intelligence & Machine Learning',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electronics & Telecommunication',
    'BCA',
    'BBA',
    'MBA',
    'M.E.',
    'Diploma Programs'
  ];

  return (
    <section id="academics" className="reveal" style={{ padding: '44px 24px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <h3 className="gradient-text">Explore Academics</h3>
        <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>Featured programs at Sahyadri Valley College</p>

        <div className="program-scroll" style={{ marginTop: 20, display: 'flex', overflowX: 'auto', gap: 12 }}>
          {programs.map((p) => (
            <div className="program-card" key={p} style={{ minWidth: 260 }}>
              <div className="glass-panel" style={{ padding: 18 }}>
                <h4>{p}</h4>
                <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>Learn more about {p} programs and curriculum.</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Academics;
