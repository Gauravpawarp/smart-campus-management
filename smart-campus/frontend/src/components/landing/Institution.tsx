import React from 'react';
import '../../pages/LandingPage.css';

const Institution: React.FC = () => {
  return (
    <section id="institution" className="reveal" style={{ padding: '48px 24px' }}>
      <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', gap: 32, alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <h3>Sahyadri Valley College of Engineering & Technology</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: 8 }}>
            Rajuri, Near Alephata, Kalyan-Nagar Highway, Taluka Junnar, District Pune
          </p>

          <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
            <div className="badge badge-admin">AICTE Approved</div>
            <div className="badge badge-admin">DTE Approved</div>
            <div className="badge badge-admin">Affiliated to SPPU</div>
            <div className="badge badge-admin">Affiliated to MSBTE</div>
            <div className="badge badge-admin">NAAC Accredited</div>
          </div>
        </div>

        <div style={{ width: 420 }}>
          <div className="glass-panel" style={{ padding: 18 }}>
            <h4 style={{ marginBottom: 8 }}>Contact</h4>
            <p style={{ color: 'var(--text-secondary)' }}>Phone: +91-xxx-xxxxxxx • Email: info@sahyadrivalley.edu</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Institution;
