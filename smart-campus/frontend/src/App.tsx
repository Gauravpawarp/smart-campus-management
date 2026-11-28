import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SiteConfigProvider, useSiteConfig } from './context/SiteConfigContext';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import LandingPage from './pages/LandingPage';
import { DevAdminPage } from './pages/DevAdminPage';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

const MainContent: React.FC = () => {
  const { user, loading, sessionError, retrySession } = useAuth();
  const campus = useSiteConfig();

  if (loading || campus.loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-muted)',
        }}
      >
        Loading Smart Campus System...
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      {sessionError ? (
        <main className="workspace"><p role="alert">{sessionError}</p><button onClick={retrySession}>Retry session</button></main>
      ) : user && campus.error ? (
        <main className="workspace">
          <p role="alert">{campus.error}</p>
          <button onClick={() => void campus.reload()}>Retry campus configuration</button>
        </main>
      ) : user ? (
        <DashboardPage />
      ) : (
        <LoginPage />
      )}
    </div>
  );
};

export function App() {
  return (
    <SiteConfigProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/landing" replace />} />
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/login" element={<MainContent />} />
            <Route path="/admin" element={<DevAdminPage />} />
            <Route path="/admin/login" element={<DevAdminPage />} />
            <Route path="/institute-login" element={<Navigate to="/admin" replace />} />
            <Route path="/institute" element={<Navigate to="/admin" replace />} />
            <Route path="/dev/login" element={<Navigate to="/admin" replace />} />
            <Route path="/dev" element={<Navigate to="/admin" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </SiteConfigProvider>
  );
}

export default App;
