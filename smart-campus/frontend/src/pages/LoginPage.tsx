import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { apiClient } from '../api/client';
import { LogIn, UserPlus, Sparkles, Shield, UserCheck, ArrowRight, Eye, EyeOff, Building2 } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const { siteConfig } = useSiteConfig();
  const [isRegister, setIsRegister] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');
  const [role, setRole] = useState<'hod' | 'teacher' | 'student' | 'staff'>('student');
  const [departmentOptions, setDepartmentOptions] = useState<string[]>(['Computer Science', 'AI & DS']);
  const [department, setDepartment] = useState<string>('Computer Science');
  const [departmentMode, setDepartmentMode] = useState<'select' | 'other'>('select');
  const [customDepartment, setCustomDepartment] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  useEffect(() => {
    const loadDepartments = async () => {
      try {
        const response = await apiClient.get('/auth/departments');
        const departments = Array.isArray(response.data.departments) ? response.data.departments : [];
        setDepartmentOptions((current) => {
          const merged = new Set([...current, ...departments]);
          return Array.from(merged).sort((left, right) => left.localeCompare(right));
        });
      } catch {
        // Keep the built-in defaults if the endpoint is unavailable.
      }
    };

    loadDepartments();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    const selectedDepartment = departmentMode === 'other' ? customDepartment.trim() : department;
    if (isRegister && !selectedDepartment) {
      setError('Please select a department or add a new one.');
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        const res: any = await register({
          email,
          password,
          fullName,
          role,
          department: selectedDepartment,
          studentId: role === 'student' ? `STU-${Date.now().toString().slice(-4)}` : undefined,
          employeeId: role !== 'student' ? `EMP-${Date.now().toString().slice(-4)}` : undefined,
        });

        if (res?.requiresApproval) {
          setInfoMessage('🎉 Registration submitted! Your account is pending Admin approval. An administrator must approve your login before you can sign in.');
          setIsRegister(false);
        } else {
          navigate('/login');
        }

        if (selectedDepartment && !departmentOptions.includes(selectedDepartment)) {
          setDepartmentOptions((current) => Array.from(new Set([...current, selectedDepartment])).sort((left, right) => left.localeCompare(right)));
        }
      } else {
        await login(email, password);
        navigate('/login');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: 'calc(100vh - 80px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px 16px', background: 'var(--bg-main)' }}>
      <div
        className="glass-panel animate-fade-in"
        style={{
          width: '100%',
          maxWidth: '460px',
          padding: '40px',
          position: 'relative',
          overflow: 'hidden',
          borderColor: '#e2e8f0',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.03)',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div
            style={{
              display: 'inline-flex',
              width: '80px',
              height: '80px',
              borderRadius: '20px',
              background: '#f8fafc',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
              border: '1px solid #e2e8f0',
              marginBottom: '16px',
              padding: siteConfig.logoUrl ? '10px' : '0',
              overflow: 'hidden',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {siteConfig.logoUrl ? (
              <img
                src={siteConfig.logoUrl}
                alt={siteConfig.systemName || 'Institution Logo'}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            ) : (
              <Building2 size={36} color="var(--primary)" />
            )}
          </div>
          <h2 style={{ fontSize: '26px', fontWeight: '800', color: '#0f172a' }}>
            {isRegister
              ? 'Create Campus Account'
              : siteConfig.systemName
              ? `${siteConfig.systemName} Access`
              : 'Portal Access'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px' }}>
            {isRegister ? 'Register your profile to access institutional resources' : 'Sign in with your campus role & credentials'}
          </p>
        </div>

        {infoMessage && (
          <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '14px 18px', borderRadius: '12px', color: '#065f46', fontSize: '13px', marginBottom: '24px' }}>
            {infoMessage}
          </div>
        )}

        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fecdd3', padding: '12px 16px', borderRadius: '10px', color: '#9f1239', fontSize: '13px', marginBottom: '24px' }}>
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
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ paddingRight: '44px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '4px',
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {isRegister && (
            <>
              <div>
                <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '8px' }}>
                  Role Selection
                </label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(['student', 'teacher', 'hod', 'staff'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={role === r ? 'btn-primary' : 'btn-secondary'}
                      style={{ flex: 1, minWidth: '70px', padding: '8px', fontSize: '11px', textTransform: 'uppercase', fontWeight: '700' }}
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <select
                    className="input-field"
                    value={departmentMode === 'other' ? '__other__' : department}
                    onChange={(e) => {
                      const nextValue = e.target.value;
                      if (nextValue === '__other__') {
                        setDepartmentMode('other');
                        setDepartment('');
                        return;
                      }

                      setDepartmentMode('select');
                      setDepartment(nextValue);
                      setCustomDepartment('');
                    }}
                  >
                    {departmentOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                    <option value="__other__">Other - add new department</option>
                  </select>

                  {departmentMode === 'other' && (
                    <input
                      type="text"
                      className="input-field"
                      placeholder="Type a new department name"
                      value={customDepartment}
                      onChange={(e) => setCustomDepartment(e.target.value)}
                    />
                  )}
                </div>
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
            style={{ background: 'none', color: 'var(--primary)', border: 'none', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
          >
            {isRegister ? 'Already registered? Sign In' : 'New user? Create an account'}
          </button>
        </div>
      </div>
    </div>
  );
};
