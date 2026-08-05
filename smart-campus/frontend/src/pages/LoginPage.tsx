import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { GraduationCap, LogIn, UserPlus, Sparkles, Shield, UserCheck, ArrowRight } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('admin@smartcampus.edu');
  const [password, setPassword] = useState<string>('admin123');
  const [fullName, setFullName] = useState<string>('');
  const [role, setRole] = useState<'admin' | 'faculty' | 'student'>('admin');
  const [department, setDepartment] = useState<string>('Computer Science');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegister) {
        await register({
          email,
          password,
          fullName,
          role,
          department,
          studentId: role === 'student' ? `STU-${Date.now().toString().slice(-4)}` : undefined,
          employeeId: role !== 'student' ? `EMP-${Date.now().toString().slice(-4)}` : undefined,
        });
      } else {
        await login(email, password);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const setPresetCredentials = (presetRole: 'admin' | 'student' | 'faculty') => {
    setIsRegister(false);
    setRole(presetRole);
    if (presetRole === 'admin') {
      setEmail('admin@smartcampus.edu');
      setPassword('admin123');
    } else if (presetRole === 'student') {
      setEmail('student@smartcampus.edu');
      setPassword('student123');
    }
  };

  return (
    <div style={{ minHeight: 'calc(100vh - 80px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>
      <div
        className="glass-panel animate-fade-in"
        style={{
          width: '100%',
          maxWidth: '460px',
          padding: '40px',
          position: 'relative',
          overflow: 'hidden',
          borderColor: 'rgba(99, 102, 241, 0.25)',
        }}
      >
        {/* Glow accent */}
        <div style={{ position: 'absolute', top: '-100px', right: '-100px', width: '200px', height: '200px', background: 'var(--primary-glow)', filter: 'blur(60px)', pointerEvents: 'none' }} />

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div
            style={{
              display: 'inline-flex',
              padding: '14px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, #6366f1, #06b6d4)',
              boxShadow: '0 0 25px rgba(99, 102, 241, 0.4)',
              marginBottom: '16px',
            }}
          >
            <GraduationCap size={32} color="#ffffff" />
          </div>
          <h2 style={{ fontSize: '26px', fontWeight: '800', color: '#ffffff' }} className="gradient-text">
            {isRegister ? 'Create Campus Account' : 'Portal Access'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px' }}>
            {isRegister ? 'Register your profile to access institutional resources' : 'Sign in with your campus role & credentials'}
          </p>
        </div>

        {error && (
          <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '12px 16px', borderRadius: '10px', color: '#fb7185', fontSize: '13px', marginBottom: '24px' }}>
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {isRegister && (
            <div>
              <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '8px' }}>
                Full Name
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="e.g. Alex Johnson"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          )}

          <div>
            <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '8px' }}>
              Campus Email
            </label>
            <input
              type="email"
              className="input-field"
              placeholder="name@smartcampus.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '8px' }}>
              Password
            </label>
            <input
              type="password"
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {isRegister && (
            <>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '8px' }}>
                  Role Selection
                </label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {(['student', 'faculty', 'admin'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={role === r ? 'btn-primary' : 'btn-secondary'}
                      style={{ flex: 1, padding: '8px', fontSize: '12px', textTransform: 'capitalize' }}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '8px' }}>
                  Department
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="e.g. Computer Science"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary"
            style={{
              marginTop: '10px',
              padding: '13px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '8px',
              fontSize: '15px',
            }}
          >
            {loading ? 'Authenticating...' : isRegister ? 'Create Account' : 'Sign In to Portal'}
            <ArrowRight size={18} />
          </button>
        </form>

        {/* Toggle Mode */}
        <div style={{ marginTop: '28px', textAlign: 'center' }}>
          <button
            type="button"
            onClick={() => { setIsRegister(!isRegister); setError(null); }}
            style={{ background: 'none', color: 'var(--accent-cyan)', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
          >
            {isRegister ? 'Already registered? Sign In' : 'New user? Create an account'}
          </button>
        </div>

        {/* Demo Fast Login Pills */}
        {!isRegister && (
          <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--border)' }}>
            <p style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '10px', textAlign: 'center' }}>
              ⚡ Fast Demo Role Login
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setPresetCredentials('admin')}
                className="btn-secondary"
                style={{ flex: 1, padding: '8px', fontSize: '12px', border: '1px solid rgba(244, 63, 94, 0.3)', color: '#fb7185' }}
              >
                Admin Demo
              </button>
              <button
                type="button"
                onClick={() => setPresetCredentials('student')}
                className="btn-secondary"
                style={{ flex: 1, padding: '8px', fontSize: '12px', border: '1px solid rgba(16, 185, 129, 0.3)', color: '#34d399' }}
              >
                Student Demo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
