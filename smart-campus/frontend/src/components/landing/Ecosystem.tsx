import React from 'react';
import '../../pages/LandingPage.css';

const Ecosystem: React.FC = () => {
  return (
    <section id="ecosystem" className="reveal" style={{ padding: '60px 24px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', textAlign: 'center' }}>
        <h2 className="gradient-text">Everything Your Campus Needs. Connected.</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: 12 }}>A visual ecosystem connecting core campus modules in one platform.</p>

        <div className="ecosystem-visual" style={{ marginTop: 36, position: 'relative', height: 420 }}>
          <div className="center-node glass-panel" style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', padding: 24 }}>SMART CAMPUS</div>
          <div className="module node academics" style={{ position: 'absolute', left: '20%', top: '20%' }}>ACADEMICS</div>
          <div className="module node attendance" style={{ position: 'absolute', left: '75%', top: '18%' }}>ATTENDANCE</div>
          <div className="module node exam" style={{ position: 'absolute', left: '12%', top: '62%' }}>EXAMINATION</div>
          <div className="module node library" style={{ position: 'absolute', left: '78%', top: '62%' }}>LIBRARY</div>
          <div className="module node hostel" style={{ position: 'absolute', left: '40%', top: '6%' }}>HOSTEL</div>
          <div className="module node finance" style={{ position: 'absolute', left: '40%', top: '84%' }}>FINANCE</div>
          <div className="module node placement" style={{ position: 'absolute', left: '6%', top: '38%' }}>PLACEMENT</div>
          <div className="module node ai" style={{ position: 'absolute', left: '88%', top: '38%' }}>AI ASSISTANT</div>

          <svg className="ecosystem-lines" viewBox="0 0 900 600" preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0 }}>
            <path className="conn" d="M450 300 L300 160" />
            <path className="conn" d="M450 300 L600 160" />
            <path className="conn" d="M450 300 L240 320" />
            <path className="conn" d="M450 300 L660 320" />
            <path className="conn" d="M450 300 L360 480" />
            <path className="conn" d="M450 300 L540 480" />
          </svg>
        </div>
      </div>
    </section>
  );
};

export default Ecosystem;
