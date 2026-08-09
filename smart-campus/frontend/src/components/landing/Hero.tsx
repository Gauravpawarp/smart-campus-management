import React from 'react';
import { Link } from 'react-router-dom';
import '../../pages/LandingPage.css';

const ICONS = {
  book: '/src/assets/landing/icon-book.svg',
  calendar: '/src/assets/landing/icon-calendar.svg',
  bot: '/src/assets/landing/icon-bot.svg',
};

const Hero: React.FC = () => {
  return (
    <main className="landing-hero reveal">
      <div className="content">
        <div style={{ maxWidth: 740 }}>
          <h1 className="gradient-text" style={{ fontSize: 52 }}>SMART CAMPUS</h1>
          <h2 style={{ marginTop: 8, color: 'var(--text-secondary)', fontWeight: 600 }}>An Intelligent Digital Campus Platform</h2>

          <p style={{ marginTop: 20, fontSize: 18, color: 'var(--text-secondary)' }}>
            One Intelligent Platform. One Connected Campus. Connect students, faculty and services with modern tools for
            attendance, academics, finance, hostel, placements and a campus AI assistant.
          </p>

          <div className="cta-row">
            <Link to="/login" className="btn-primary">Explore Smart Campus</Link>
            <a href="#modules" className="btn-secondary">View Platform</a>
          </div>

          <div style={{ marginTop: 18, color: 'var(--text-muted)', display: 'flex', gap: 18, alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ fontWeight: 700, fontSize: 18 }}>Attendance</div>
              <div style={{ color: 'var(--accent-emerald)', fontWeight: 800 }}>92%</div>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div style={{ fontWeight: 700 }}>Today's Classes</div>
              <div style={{ color: 'var(--primary)', fontWeight: 800 }}>4</div>
            </div>
          </div>

          <div style={{ marginTop: 22, color: 'var(--text-muted)' }}>EXPLORE THE CAMPUS ↓</div>
        </div>
      </div>

      <div className="visual-panel">
        <div className="mockup-3d">
          <div className="card base" />
          <div className="card mid" />
          <div className="card top" />
        </div>

        <div style={{ position: 'absolute', left: 18, top: 18 }} className="floating-icon"><img src={ICONS.book} alt="book"/></div>
        <div style={{ position: 'absolute', right: 20, top: 50, animationDelay: '1s' }} className="floating-icon"><img src={ICONS.calendar} alt="calendar"/></div>
        <div style={{ position: 'absolute', right: 40, bottom: 36, animationDelay: '2s' }} className="floating-icon"><img src={ICONS.bot} alt="bot"/></div>
        <div style={{ position: 'absolute', left: 40, bottom: 48, animationDelay: '3s' }} className="floating-icon"><img src={ICONS.calendar} alt="mini"/></div>

        <img src="/src/assets/landing/ai-hero-1.svg" alt="hero-illustration" style={{ position: 'absolute', right: -20, bottom: -10, width: 420, height: 'auto', pointerEvents: 'none' }} />
      </div>
    </main>
  );
};

export default Hero;
