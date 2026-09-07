import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppModeProvider } from './context/AppModeContext';
import { SiteConfigProvider } from './context/SiteConfigContext';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import LandingPage from './pages/LandingPage';
import { DevAdminPage } from './pages/DevAdminPage';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

const MainContent: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
        Loading Smart Campus System...
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      {user ? <DashboardPage /> : <LoginPage />}
    </div>
  );
};

export function App() {
  return (
    <SiteConfigProvider>
      <AppModeProvider>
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
      </AppModeProvider>
    </SiteConfigProvider>
  );
}

export default App;
