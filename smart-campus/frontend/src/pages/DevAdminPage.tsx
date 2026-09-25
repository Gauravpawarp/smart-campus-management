import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useAuth } from '../context/AuthContext';
import {
  Sliders,
  Palette,
  Layout,
  Layers,
  RotateCcw,
  ExternalLink,
  CheckCircle2,
  Upload,
  Check,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Cpu,
  Lock,
  KeyRound,
  LogOut,
  Building2,
  Mail,
  ShieldCheck,
  Eye,
  EyeOff,
  Trash2,
  Plus,
  Type,
} from 'lucide-react';

export const DevAdminPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, login, logout, register } = useAuth();
  const {
    siteConfig,
    updateSiteConfig,
    updateModuleConfig,
    addModuleConfig,
    deleteModuleConfig,
    toggleModuleVisibility,
    resetToDefaults,
  } = useSiteConfig();

  const [activeTab, setActiveTab] = useState<'branding' | 'theme' | 'typography' | 'hero' | 'modules' | 'advanced'>('branding');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Module Form State
  const [newTitle, setNewTitle] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  const handleAddModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) {
      showToast('Please provide both Title and Description');
      return;
    }
    const id = newTitle.toLowerCase().replace(/[^a-z0-9]/g, '-');
    addModuleConfig({
      id,
      title: newTitle.trim(),
      tag: newTag.trim() || 'Custom Feature',
      desc: newDesc.trim(),
      enabled: true,
    });
    setNewTitle('');
    setNewTag('');
    setNewDesc('');
    setShowAddForm(false);
    showToast('Added new module to landing page!');
  };

  // Dev Authentication Guard State (Passcode set by college)
  const [passcode, setPasscode] = useState('');
  const [loginInstituteCode, setLoginInstituteCode] = useState('');
  const [adminLoginEmail, setAdminLoginEmail] = useState('');
  const [adminLoginPassword, setAdminLoginPassword] = useState('');
  const [loginMethod, setLoginMethod] = useState<'passcode' | 'adminAccount'>('passcode');
  const [showPasscode, setShowPasscode] = useState(false);
  const [showAdminLoginPassword, setShowAdminLoginPassword] = useState(false);
  const [showMasterPasscode, setShowMasterPasscode] = useState(false);
  const [passcodeError, setPasscodeError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isDevUnlocked, setIsDevUnlocked] = useState<boolean>(() => {
    return sessionStorage.getItem('dev_portal_unlocked') === 'true';
  });

  // First-Time Institution Setup Form State
  const [initName, setInitName] = useState('');
  const [initCode, setInitCode] = useState('');
  const [initTagline, setInitTagline] = useState('');
  const [initLogoUrl, setInitLogoUrl] = useState('');
  const [initAdminName, setInitAdminName] = useState('');
  const [initAdminEmail, setInitAdminEmail] = useState('');
  const [initAdminPassword, setInitAdminPassword] = useState('');
  const [showInitAdminPassword, setShowInitAdminPassword] = useState(false);
  const [initPasscode, setInitPasscode] = useState('');
  const [showInitPasscode, setShowInitPasscode] = useState(false);
  const [initError, setInitError] = useState('');
  const [isSubmittingInit, setIsSubmittingInit] = useState(false);

  const handleInitialSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInitError('');
    if (!initName.trim()) {
      setInitError('Please enter your Institution / College Name.');
      return;
    }
    if (!initCode.trim()) {
      setInitError('Please enter a unique Institute Code (e.g. IITB, SVET, MIT, CAMPUS01).');
      return;
    }
    if (!initAdminName.trim()) {
      setInitError('Please enter the System Admin Full Name.');
      return;
    }
    if (!initAdminEmail.trim() || !initAdminEmail.includes('@')) {
      setInitError('Please enter a valid official Admin Email.');
      return;
    }
    if (!initAdminPassword.trim() || initAdminPassword.length < 6) {
      setInitError('Admin Password must be at least 6 characters.');
      return;
    }
    if (!initPasscode.trim() || initPasscode.trim().length < 4) {
      setInitError('Superadmin Master Password must be at least 4 numeric digits.');
      return;
    }

    setIsSubmittingInit(true);
    try {
      // 1. Update site configuration
      await updateSiteConfig({
        systemName: initName.trim(),
        instituteCode: initCode.trim().toUpperCase(),
        systemTagline: initTagline.trim() || 'Institutional Operations OS & AI Assistant',
        logoUrl: initLogoUrl.trim(),
        masterPasscode: initPasscode.trim(),
        isConfigured: true,
      });

      // 2. Register single system admin
      await register({
        fullName: initAdminName.trim(),
        email: initAdminEmail.trim().toLowerCase(),
        password: initAdminPassword.trim(),
        role: 'admin',
        department: 'Administration',
      });

      // 3. Authenticate admin session
      await login(initAdminEmail.trim().toLowerCase(), initAdminPassword.trim());

      sessionStorage.setItem('dev_portal_unlocked', 'true');
      setIsDevUnlocked(true);
      showToast('🎉 Institution Initialized & System Admin Created Successfully!');
    } catch (err: any) {
      setInitError(err.response?.data?.message || err.message || 'Failed to initialize institution setup.');
    } finally {
      setIsSubmittingInit(false);
    }
  };

  // Unlocked if logged in as Institutional Admin OR master passcode matches
  const isSuperadminAuthorized = isDevUnlocked || user?.role === 'admin';

  const handlePasscodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeError('');
    if (!passcode.trim()) {
      setPasscodeError('Please enter the Superadmin master passcode.');
      return;
    }
    try {
      const res = await fetch('http://localhost:3000/api/site-config/verify-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        sessionStorage.setItem('dev_portal_unlocked', 'true');
        sessionStorage.setItem('dev_portal_passcode', passcode.trim());
        setIsDevUnlocked(true);
        showToast('Superadmin Portal Authenticated!');
      } else {
        setPasscodeError(data.message || 'Numeric master password is incorrect. Check properly and try again.');
      }
    } catch {
      // Fallback check against loaded config
      if (siteConfig.masterPasscode && passcode.trim() === siteConfig.masterPasscode.trim()) {
        sessionStorage.setItem('dev_portal_unlocked', 'true');
        setIsDevUnlocked(true);
        showToast('Superadmin Portal Authenticated!');
      } else {
        setPasscodeError('Numeric master password is incorrect. Check properly and try again.');
      }
    }
  };

  const handleAdminAccountLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasscodeError('');
    if (!adminLoginEmail.trim() || !adminLoginPassword.trim()) {
      setPasscodeError('Please enter both Admin Email and Password.');
      return;
    }
    setIsLoggingIn(true);
    try {
      const loggedUser = await login(adminLoginEmail.trim(), adminLoginPassword.trim());
      if (loggedUser.role !== 'admin') {
        setPasscodeError('This account does not have System Administrator privileges.');
        return;
      }
      sessionStorage.setItem('dev_portal_unlocked', 'true');
      setIsDevUnlocked(true);
      showToast('Admin Portal Authenticated Successfully!');
    } catch (err: any) {
      setPasscodeError(err.response?.data?.message || err.message || 'Invalid Admin Email or Password.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLockPortal = () => {
    sessionStorage.removeItem('dev_portal_unlocked');
    setIsDevUnlocked(false);
    showToast('Superadmin session locked.');
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const instituteColorPresets = [
    { name: 'Royal Blue', color: '#2563eb' },
    { name: 'Emerald Green', color: '#059669' },
    { name: 'Deep Violet', color: '#7c3aed' },
    { name: 'Indigo Pulse', color: '#4f46e5' },
    { name: 'Crimson Red', color: '#dc2626' },
    { name: 'Amber Gold', color: '#d97706' },
    { name: 'Teal Cyan', color: '#0d9488' },
    { name: 'Slate Dark', color: '#0f172a' },
  ];

  const fontPresets = [
    { name: 'Inter', desc: 'Modern Clean Sans-Serif (Default)', family: 'Inter' },
    { name: 'Outfit', desc: 'Sleek & Tech-Forward', family: 'Outfit' },
    { name: 'Plus Jakarta Sans', desc: 'Premium Corporate UI', family: 'Plus Jakarta Sans' },
    { name: 'Poppins', desc: 'Friendly Geometric', family: 'Poppins' },
    { name: 'Roboto', desc: 'Classic Standard', family: 'Roboto' },
  ];

  // Handle local image file upload from computer
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast('Image file size must be under 5MB');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          updateSiteConfig({ logoUrl: result });
          showToast('Uploaded logo from local computer!');
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // If site is not yet configured, render First-Time Institution Setup Wizard
  if (!siteConfig.isConfigured || !siteConfig.masterPasscode) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '560px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '20px',
            padding: '36px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <Building2 size={28} color={siteConfig.primaryColor || '#2563eb'} />
            </div>

            <h2 style={{ fontSize: '23px', fontWeight: 800, margin: '0 0 6px', color: '#0f172a' }}>
              Create & Initialize Institute
            </h2>
            <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.5, margin: 0 }}>
              Set up your institution details, establish the primary System Administrator, and secure the portal.
            </p>
          </div>

          <form onSubmit={handleInitialSetupSubmit}>
            {/* Section 1: Institution Details */}
            <div style={{ marginBottom: '20px', padding: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <Building2 size={16} color="var(--primary)" />
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>1. Institution Information</span>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '5px', color: '#475569', textTransform: 'uppercase' }}>
                  Institution / College Name *
                </label>
                <input
                  type="text"
                  value={initName}
                  onChange={(e) => setInitName(e.target.value)}
                  placeholder="Enter institution or university name"
                  required
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                    background: '#ffffff',
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '5px', color: '#475569', textTransform: 'uppercase' }}>
                  Institute Code (Unique Identifier) *
                </label>
                <input
                  type="text"
                  value={initCode}
                  onChange={(e) => setInitCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                  placeholder="e.g. IITB / SVET / MIT / CAMPUS01"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    boxSizing: 'border-box',
                    background: '#ffffff',
                  }}
                />
                <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '3px' }}>
                  Used for institutional verification & portal logins.
                </span>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '5px', color: '#475569', textTransform: 'uppercase' }}>
                  Tagline / Subtitle
                </label>
                <input
                  type="text"
                  value={initTagline}
                  onChange={(e) => setInitTagline(e.target.value)}
                  placeholder="Enter institution tagline or subtitle"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                    background: '#ffffff',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '5px', color: '#475569', textTransform: 'uppercase' }}>
                  Institute Logo (Local File or URL)
                </label>

                {initLogoUrl && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', padding: '6px 10px', background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                    <img src={initLogoUrl} alt="Logo Preview" style={{ width: '32px', height: '32px', objectFit: 'contain', borderRadius: '6px', border: '1px solid #e2e8f0' }} />
                    <div style={{ flex: 1, minWidth: 0, fontSize: '11px', color: '#475569', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {initLogoUrl.startsWith('data:') ? 'Local Computer File' : initLogoUrl}
                    </div>
                    <button
                      type="button"
                      onClick={() => setInitLogoUrl('')}
                      style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="text"
                    value={initLogoUrl.startsWith('data:') ? '' : initLogoUrl}
                    onChange={(e) => setInitLogoUrl(e.target.value)}
                    placeholder={initLogoUrl.startsWith('data:') ? 'Local image selected ✓' : 'Paste image URL or choose file →'}
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '13px',
                      boxSizing: 'border-box',
                      background: '#ffffff',
                    }}
                  />

                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: 'var(--primary)',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Upload size={14} />
                    <span>Choose File</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) {
                            alert('Image file size must be under 5MB');
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const result = event.target?.result as string;
                            if (result) {
                              setInitLogoUrl(result);
                            }
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Section 2: Primary Administrator Account */}
            <div style={{ marginBottom: '20px', padding: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <ShieldCheck size={16} color="var(--primary)" />
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>2. System Administrator Login Credentials</span>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '5px', color: '#475569', textTransform: 'uppercase' }}>
                  Admin Full Name *
                </label>
                <input
                  type="text"
                  value={initAdminName}
                  onChange={(e) => setInitAdminName(e.target.value)}
                  placeholder="e.g. Chief Administrator"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                    background: '#ffffff',
                  }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '5px', color: '#475569', textTransform: 'uppercase' }}>
                  Admin Official Email *
                </label>
                <input
                  type="email"
                  value={initAdminEmail}
                  onChange={(e) => setInitAdminEmail(e.target.value)}
                  placeholder="admin@institution.edu"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                    background: '#ffffff',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, marginBottom: '5px', color: '#475569', textTransform: 'uppercase' }}>
                  Admin Login Password *
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showInitAdminPassword ? 'text' : 'password'}
                    value={initAdminPassword}
                    onChange={(e) => setInitAdminPassword(e.target.value)}
                    placeholder="Create admin password (min 6 characters)"
                    required
                    style={{
                      width: '100%',
                      padding: '10px 42px 10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      background: '#ffffff',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowInitAdminPassword((v) => !v)}
                    aria-label={showInitAdminPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px',
                    }}
                  >
                    {showInitAdminPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <span style={{ fontSize: '11px', color: '#64748b', display: 'block', marginTop: '3px' }}>
                  This creates the single authorized System Admin account for your institution.
                </span>
              </div>
            </div>

            {/* Section 3: Root Superadmin Master Password */}
            <div style={{ marginBottom: '20px', padding: '16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                <KeyRound size={16} color="var(--primary)" />
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>3. Superadmin Master Password (Emergency Root Key)</span>
              </div>

              <div style={{ position: 'relative', marginBottom: '10px' }}>
                <input
                  type={showInitPasscode ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={initPasscode}
                  onChange={(e) => setInitPasscode(e.target.value.replace(/\D/g, ''))}
                  placeholder="Set numeric master password (e.g. 6 digits)"
                  required
                  style={{
                    width: '100%',
                    padding: '10px 42px 10px 38px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                    background: '#ffffff',
                  }}
                />
                <KeyRound
                  size={16}
                  color="#94a3b8"
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
                />
                <button
                  type="button"
                  onClick={() => setShowInitPasscode((v) => !v)}
                  aria-label={showInitPasscode ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '4px',
                  }}
                >
                  {showInitPasscode ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Informative Explanation Box */}
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.02)',
                  fontSize: '11.5px',
                  lineHeight: '1.45',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, marginBottom: '4px', color: '#0f172a' }}>
                  <ShieldCheck size={14} color="var(--primary)" />
                  <span>Why this master password is required:</span>
                </div>
                <ul style={{ margin: 0, paddingLeft: '16px', color: '#475569' }}>
                  <li><strong style={{ color: '#0f172a' }}>Protects System Branding:</strong> Restricts editing of college name, logo, colors & active modules.</li>
                  <li><strong style={{ color: '#0f172a' }}>Emergency Root Recovery:</strong> Direct console unlock even if admin account credentials are lost.</li>
                </ul>
              </div>
            </div>

            {initError && (
              <div style={{ fontSize: '13px', color: '#ef4444', marginBottom: '16px', fontWeight: 600, padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px' }}>
                {initError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmittingInit}
              style={{
                width: '100%',
                padding: '13px',
                borderRadius: '10px',
                border: 'none',
                background: siteConfig.primaryColor || '#2563eb',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 700,
                cursor: isSubmittingInit ? 'not-allowed' : 'pointer',
                opacity: isSubmittingInit ? 0.7 : 1,
                boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
            >
              {isSubmittingInit ? 'Initializing Institution...' : 'Initialize Institution & Launch Portal'}
              <ArrowRight size={16} />
            </button>
          </form>

          <button
            onClick={() => navigate('/landing')}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              marginTop: '16px',
              display: 'block',
              width: '100%',
            }}
          >
            ← Return to Public Site
          </button>
        </div>
      </div>
    );
  }

  // If not authorized, render single Password Login Screen with tabs
  if (!isSuperadminAuthorized) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '440px',
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '20px',
            padding: '36px',
            boxShadow: '0 10px 30px rgba(0,0,0,0.04)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            {siteConfig.logoUrl ? (
              <img src={siteConfig.logoUrl} alt="Logo" style={{ width: '36px', height: '36px', objectFit: 'contain' }} />
            ) : (
              <ShieldCheck size={28} color={siteConfig.primaryColor} />
            )}
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: 800, margin: '0 0 6px', color: '#0f172a' }}>
            {siteConfig.systemName || 'Institution'} Admin Portal
          </h2>

          {siteConfig.instituteCode && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 12px', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '12px', fontSize: '12px', fontWeight: 700, color: siteConfig.primaryColor, marginBottom: '16px' }}>
              <span>Institute Code:</span>
              <span style={{ letterSpacing: '0.05em' }}>{siteConfig.instituteCode}</span>
            </div>
          )}

          <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.5, margin: '0 0 20px' }}>
            Authenticate with your Superadmin Master Password or Admin Account to configure the institution.
          </p>

          {/* Login Method Toggle */}
          <div style={{ display: 'flex', gap: '6px', background: '#f1f5f9', padding: '4px', borderRadius: '10px', marginBottom: '20px' }}>
            <button
              type="button"
              onClick={() => setLoginMethod('passcode')}
              style={{
                flex: 1,
                padding: '8px',
                fontSize: '12px',
                fontWeight: 700,
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                background: loginMethod === 'passcode' ? '#ffffff' : 'transparent',
                color: loginMethod === 'passcode' ? '#0f172a' : '#64748b',
                boxShadow: loginMethod === 'passcode' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
            >
              Master Passcode
            </button>
            <button
              type="button"
              onClick={() => setLoginMethod('adminAccount')}
              style={{
                flex: 1,
                padding: '8px',
                fontSize: '12px',
                fontWeight: 700,
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                background: loginMethod === 'adminAccount' ? '#ffffff' : 'transparent',
                color: loginMethod === 'adminAccount' ? '#0f172a' : '#64748b',
                boxShadow: loginMethod === 'adminAccount' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              }}
            >
              Admin Email & Password
            </button>
          </div>

          {loginMethod === 'passcode' ? (
            <form onSubmit={handlePasscodeLogin}>
              <div style={{ marginBottom: '18px', textAlign: 'left' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: '#475569' }}>
                  Superadmin Master Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPasscode ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter numeric passcode"
                    style={{
                      width: '100%',
                      padding: '11px 42px 11px 40px',
                      borderRadius: '10px',
                      border: passcodeError ? '1px solid #ef4444' : '1px solid #cbd5e1',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                    autoFocus
                    required
                  />
                  <KeyRound
                    size={18}
                    color="#94a3b8"
                    style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasscode((v) => !v)}
                    aria-label={showPasscode ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px',
                    }}
                  >
                    {showPasscode ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {passcodeError && (
                  <span style={{ fontSize: '12px', color: '#ef4444', marginTop: '6px', display: 'block', fontWeight: 600 }}>
                    {passcodeError}
                  </span>
                )}
              </div>

              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: siteConfig.primaryColor,
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                  marginBottom: '16px',
                }}
              >
                Unlock Admin Portal
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminAccountLogin}>
              <div style={{ marginBottom: '14px', textAlign: 'left' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: '#475569' }}>
                  Admin Official Email
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    value={adminLoginEmail}
                    onChange={(e) => setAdminLoginEmail(e.target.value)}
                    placeholder="admin@institution.edu"
                    style={{
                      width: '100%',
                      padding: '11px 14px 11px 40px',
                      borderRadius: '10px',
                      border: passcodeError ? '1px solid #ef4444' : '1px solid #cbd5e1',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                    autoFocus
                    required
                  />
                  <Mail
                    size={18}
                    color="#94a3b8"
                    style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '18px', textAlign: 'left' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '6px', color: '#475569' }}>
                  Admin Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showAdminLoginPassword ? 'text' : 'password'}
                    value={adminLoginPassword}
                    onChange={(e) => setAdminLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    style={{
                      width: '100%',
                      padding: '11px 42px 11px 40px',
                      borderRadius: '10px',
                      border: passcodeError ? '1px solid #ef4444' : '1px solid #cbd5e1',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                      outline: 'none',
                    }}
                    required
                  />
                  <Lock
                    size={18}
                    color="#94a3b8"
                    style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminLoginPassword((v) => !v)}
                    aria-label={showAdminLoginPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px',
                    }}
                  >
                    {showAdminLoginPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {passcodeError && (
                  <span style={{ fontSize: '12px', color: '#ef4444', marginTop: '6px', display: 'block', fontWeight: 600 }}>
                    {passcodeError}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoggingIn}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: '10px',
                  border: 'none',
                  background: siteConfig.primaryColor,
                  color: '#ffffff',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: isLoggingIn ? 'not-allowed' : 'pointer',
                  opacity: isLoggingIn ? 0.7 : 1,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                  marginBottom: '16px',
                }}
              >
                {isLoggingIn ? 'Authenticating Admin...' : 'Sign In as Administrator'}
              </button>
            </form>
          )}

          <button
            onClick={() => navigate('/landing')}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              marginTop: '12px',
            }}
          >
            ← Return to Public Website
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', color: '#0f172a', paddingBottom: '60px' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            background: '#0f172a',
            color: '#ffffff',
            padding: '12px 20px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} color="#10b981" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Admin Header */}
      <header
        style={{
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '100%',
            margin: '0 auto',
            padding: '16px 32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sliders size={20} color={siteConfig.primaryColor} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h1 style={{ fontSize: '18px', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                  Superadmin Site Customizer
                </h1>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '12px',
                    background: '#fef2f2',
                    color: '#991b1b',
                    border: '1px solid #fecaca',
                  }}
                >
                  /dev portal
                </span>
              </div>
              <p style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
                Configure pre-login website branding, institute logo, theme colors, and hero content.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={() => {
                resetToDefaults();
                showToast('Reset all pre-login settings to defaults!');
              }}
              style={{
                padding: '9px 16px',
                fontSize: '13px',
                fontWeight: 600,
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#475569',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <RotateCcw size={14} />
              Reset Defaults
            </button>

            <button
              onClick={handleLockPortal}
              style={{
                padding: '9px 16px',
                fontSize: '13px',
                fontWeight: 600,
                borderRadius: '10px',
                border: '1px solid #fecaca',
                background: '#fef2f2',
                color: '#991b1b',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <LogOut size={14} />
              Lock Portal
            </button>

            <button
              onClick={() => navigate('/landing')}
              style={{
                padding: '9px 18px',
                fontSize: '13px',
                fontWeight: 700,
                borderRadius: '10px',
                border: 'none',
                background: siteConfig.primaryColor,
                color: '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              }}
            >
              View Live Site <ExternalLink size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div style={{ width: '100%', maxWidth: '100%', margin: '32px auto 0', padding: '0 32px', boxSizing: 'border-box' }}>
        {/* Scope Note Banner */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderLeft: `4px solid ${siteConfig.primaryColor}`,
            padding: '16px 20px',
            borderRadius: '12px',
            marginBottom: '28px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '12px',
          }}
        >
          <ShieldAlert size={20} color={siteConfig.primaryColor} style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <h4 style={{ margin: '0 0 4px', fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>
              Pre-Login Customization Guard
            </h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#64748b', lineHeight: 1.5 }}>
              This portal configures pre-login visuals (branding, logo, colors, hero headers, module descriptions).
              Academic data, grades, student fee records, and authenticated user profiles remain strictly untouched.
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #e2e8f0', marginBottom: '28px' }}>
          <button
            onClick={() => setActiveTab('branding')}
            style={{
              padding: '12px 20px',
              fontSize: '14px',
              fontWeight: 700,
              border: 'none',
              borderBottom: activeTab === 'branding' ? `3px solid ${siteConfig.primaryColor}` : '3px solid transparent',
              background: 'transparent',
              color: activeTab === 'branding' ? siteConfig.primaryColor : '#64748b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Palette size={16} />
            Logo & Institute Theme Palette
          </button>

          <button
            onClick={() => setActiveTab('hero')}
            style={{
              padding: '12px 20px',
              fontSize: '14px',
              fontWeight: 700,
              border: 'none',
              borderBottom: activeTab === 'hero' ? `3px solid ${siteConfig.primaryColor}` : '3px solid transparent',
              background: 'transparent',
              color: activeTab === 'hero' ? siteConfig.primaryColor : '#64748b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Layout size={16} />
            Hero Section & Purpose Text
          </button>

          <button
            onClick={() => setActiveTab('modules')}
            style={{
              padding: '12px 20px',
              fontSize: '14px',
              fontWeight: 700,
              border: 'none',
              borderBottom: activeTab === 'modules' ? `3px solid ${siteConfig.primaryColor}` : '3px solid transparent',
              background: 'transparent',
              color: activeTab === 'modules' ? siteConfig.primaryColor : '#64748b',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Layers size={16} />
            Landing Module Content ({siteConfig.modules.length})
          </button>
        </div>

        {/* Tab 1: Logo & Theme Styling */}
        {activeTab === 'branding' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
            {/* Form Panel */}
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '28px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
              }}
            >
              <h3 style={{ fontSize: '16px', fontWeight: 800, marginTop: 0, marginBottom: '20px', color: '#0f172a' }}>
                Institute Branding & Logo
              </h3>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Institution / System Name
                </label>
                <input
                  type="text"
                  value={siteConfig.systemName}
                  onChange={(e) => {
                    updateSiteConfig({ systemName: e.target.value });
                    showToast('Updated System Name!');
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Institute Code (Unique Institutional Identifier)
                </label>
                <input
                  type="text"
                  value={siteConfig.instituteCode || ''}
                  onChange={(e) => {
                    updateSiteConfig({ instituteCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') });
                    showToast('Updated Institute Code!');
                  }}
                  placeholder="e.g. IITB / SVET / MIT / CAMPUS01"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    fontWeight: 700,
                    letterSpacing: '0.05em',
                    boxSizing: 'border-box',
                  }}
                />
                <span style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', display: 'block' }}>
                  Unique code assigned to this campus.
                </span>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Institute Superadmin Master Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showMasterPasscode ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={siteConfig.masterPasscode || '123456'}
                    onChange={(e) => {
                      updateSiteConfig({ masterPasscode: e.target.value.replace(/\D/g, '') });
                      showToast('Updated Superadmin Master Password!');
                    }}
                    placeholder="Enter numeric passcode (e.g. 123456)"
                    style={{
                      width: '100%',
                      padding: '10px 42px 10px 14px',
                      borderRadius: '10px',
                      border: '1px solid #cbd5e1',
                      fontSize: '14px',
                      boxSizing: 'border-box',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowMasterPasscode((v) => !v)}
                    aria-label={showMasterPasscode ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '4px',
                    }}
                  >
                    {showMasterPasscode ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <span style={{ fontSize: '11px', color: '#64748b', marginTop: '4px', display: 'block' }}>
                  This password is used by institution superadmins to access the <code>/dev</code> customization portal.
                </span>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  System Tagline / Sub-heading
                </label>
                <input
                  type="text"
                  value={siteConfig.systemTagline}
                  onChange={(e) => {
                    updateSiteConfig({ systemTagline: e.target.value });
                    showToast('Updated System Tagline!');
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              {/* Logo Upload Section */}
              <div style={{ marginBottom: '24px', padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px', color: '#334155' }}>
                  Institute Logo (Local Computer File OR Online URL)
                </label>

                {/* Local Computer File Upload Button */}
                <div style={{ marginBottom: '12px' }}>
                  <label
                    htmlFor="logo-file-upload"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 18px',
                      borderRadius: '10px',
                      background: siteConfig.primaryColor,
                      color: '#ffffff',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.06)',
                    }}
                  >
                    <Upload size={16} />
                    Choose Logo File from Computer
                  </label>
                  <input
                    id="logo-file-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                  />
                  <span style={{ fontSize: '12px', color: '#64748b', marginLeft: '10px' }}>
                    Supports PNG, JPG, SVG (Max 5MB)
                  </span>
                </div>

                {/* OR Online URL input */}
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: '4px' }}>
                    OR ENTER ONLINE IMAGE URL / PATH:
                  </span>
                  <input
                    type="text"
                    value={siteConfig.logoUrl}
                    onChange={(e) => {
                      updateSiteConfig({ logoUrl: e.target.value });
                      showToast('Updated Logo URL!');
                    }}
                    placeholder="Enter logo URL or upload image below"
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '13px',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>

              {/* Round Institute Color Palette */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '10px', color: '#334155' }}>
                  Institute Theme Accent Palette (Select Round Color Swatch)
                </label>

                {/* Circular Color Swatches */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
                  {instituteColorPresets.map((preset) => {
                    const isSelected = siteConfig.primaryColor.toLowerCase() === preset.color.toLowerCase();
                    return (
                      <button
                        key={preset.color}
                        title={preset.name}
                        onClick={() => {
                          updateSiteConfig({ primaryColor: preset.color });
                          showToast(`Applied ${preset.name} Institute Theme!`);
                        }}
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '50%',
                          background: preset.color,
                          border: isSelected ? '3px solid #0f172a' : '2px solid #ffffff',
                          boxShadow: isSelected ? '0 0 0 3px rgba(15, 23, 42, 0.2)' : '0 2px 5px rgba(0,0,0,0.15)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'transform 0.15s ease',
                          transform: isSelected ? 'scale(1.1)' : 'scale(1)',
                        }}
                      >
                        {isSelected && <Check size={18} color="#ffffff" strokeWidth={3} />}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Color Input */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <input
                    type="color"
                    value={siteConfig.primaryColor}
                    onChange={(e) => {
                      updateSiteConfig({ primaryColor: e.target.value });
                      showToast('Custom Institute Color Set!');
                    }}
                    style={{ width: '38px', height: '38px', borderRadius: '50%', border: 'none', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '13px', fontWeight: 700, fontFamily: 'monospace', color: '#475569' }}>
                    Custom Hex: {siteConfig.primaryColor}
                  </span>
                </div>
              </div>

              {/* Global Typography & Font Family Selector */}
              <div style={{ marginTop: '28px', paddingTop: '24px', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <Type size={18} color={siteConfig.primaryColor} />
                  <label style={{ display: 'block', fontSize: '14px', fontWeight: 800, color: '#0f172a' }}>
                    Website Typography & Global Text Font
                  </label>
                </div>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '0 0 14px' }}>
                  Select the typography style applied across the entire application and landing page.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
                  {fontPresets.map((f) => {
                    const isSelected = (siteConfig.fontFamily || 'Inter') === f.family;
                    return (
                      <button
                        key={f.family}
                        type="button"
                        onClick={() => {
                          updateSiteConfig({ fontFamily: f.family });
                          showToast(`Applied ${f.name} Typography Font!`);
                        }}
                        style={{
                          padding: '12px',
                          borderRadius: '12px',
                          border: isSelected ? `2px solid ${siteConfig.primaryColor}` : '1px solid #cbd5e1',
                          background: isSelected ? '#eff6ff' : '#ffffff',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 2px 5px rgba(0,0,0,0.05)' : 'none',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: isSelected ? siteConfig.primaryColor : '#0f172a', fontFamily: f.family }}>
                            {f.name}
                          </span>
                          {isSelected && <Check size={14} color={siteConfig.primaryColor} strokeWidth={3} />}
                        </div>
                        <span style={{ fontSize: '10px', color: '#64748b', display: 'block', lineHeight: 1.3 }}>
                          {f.desc}
                        </span>
                        <div style={{ marginTop: '8px', fontSize: '12px', fontWeight: 600, color: '#334155', fontFamily: f.family }}>
                          Aa Bb Cc 123
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Live Logo & Header Preview Panel */}
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '28px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
              }}
            >
              <h3 style={{ fontSize: '16px', fontWeight: 800, marginTop: 0, marginBottom: '20px', color: '#0f172a' }}>
                Live Header Navbar Preview
              </h3>

              <div
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '14px',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '24px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {siteConfig.logoUrl ? (
                      <img src={siteConfig.logoUrl} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      <Cpu size={22} color={siteConfig.primaryColor} />
                    )}
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '16px', fontWeight: 800, color: siteConfig.primaryColor }}>{siteConfig.systemName}</span>
                    </div>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>{siteConfig.systemTagline}</span>
                  </div>
                </div>

                <button
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    background: siteConfig.primaryColor,
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 700,
                    border: 'none',
                  }}
                >
                  Sign In
                </button>
              </div>

              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '16px',
                  fontSize: '13px',
                  color: '#475569',
                  lineHeight: 1.6,
                }}
              >
                <strong>📌 Live Sync:</strong> Updating the Institution Name, Tagline, Logo (uploaded or URL), or Round Theme Swatch will instantly update the headers across <code>/landing</code> and <code>/login</code>.
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Hero Section & Purpose Text */}
        {activeTab === 'hero' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
            {/* Form Inputs */}
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '28px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
              }}
            >
              <h3 style={{ fontSize: '16px', fontWeight: 800, marginTop: 0, marginBottom: '20px', color: '#0f172a' }}>
                Hero Text & Value Proposition
              </h3>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Hero Eyebrow Badge Text
                </label>
                <input
                  type="text"
                  value={siteConfig.heroBadgeText}
                  onChange={(e) => {
                    updateSiteConfig({ heroBadgeText: e.target.value });
                    showToast('Updated Hero Eyebrow Badge!');
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Main Hero Title Line
                </label>
                <input
                  type="text"
                  value={siteConfig.heroTitleMain}
                  onChange={(e) => {
                    updateSiteConfig({ heroTitleMain: e.target.value });
                    showToast('Updated Hero Main Title!');
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Highlighted Title Line (Primary Colored)
                </label>
                <input
                  type="text"
                  value={siteConfig.heroTitleHighlight}
                  onChange={(e) => {
                    updateSiteConfig({ heroTitleHighlight: e.target.value });
                    showToast('Updated Highlighted Title Line!');
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px', color: '#334155' }}>
                  Hero Purpose / Subtitle Description
                </label>
                <textarea
                  rows={4}
                  value={siteConfig.heroSubtitle}
                  onChange={(e) => {
                    updateSiteConfig({ heroSubtitle: e.target.value });
                    showToast('Updated Hero Purpose Subtitle!');
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    fontSize: '14px',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
            </div>

            {/* Live Hero Preview */}
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '28px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
              }}
            >
              <h3 style={{ fontSize: '16px', fontWeight: 800, marginTop: 0, marginBottom: '20px', color: '#0f172a' }}>
                Live Hero Section Preview
              </h3>

              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '16px',
                  padding: '32px 24px',
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '5px 14px',
                    borderRadius: '30px',
                    background: '#eff6ff',
                    border: '1px solid #bfdbfe',
                    color: siteConfig.primaryColor,
                    fontSize: '11px',
                    fontWeight: 700,
                    marginBottom: '16px',
                  }}
                >
                  <Sparkles size={12} color={siteConfig.primaryColor} />
                  <span>{siteConfig.heroBadgeText}</span>
                </div>

                <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', margin: '0 0 10px', lineHeight: 1.25 }}>
                  {siteConfig.heroTitleMain} <br />
                  <span style={{ color: siteConfig.primaryColor }}>{siteConfig.heroTitleHighlight}</span>
                </h2>

                <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.5, margin: '0 0 20px' }}>
                  {siteConfig.heroSubtitle}
                </p>

                <button
                  style={{
                    padding: '10px 22px',
                    borderRadius: '10px',
                    background: siteConfig.primaryColor,
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 700,
                    border: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  Sign In to Portal <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Landing Module Content */}
        {activeTab === 'modules' && (
          <div
            style={{
              background: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '16px',
              padding: '28px',
              boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                  Pre-Login Landing Modules Content & Visibility
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0' }}>
                  Add new modules, edit existing ones, toggle visibility, or delete modules from the landing page.
                </p>
              </div>

              <button
                onClick={() => setShowAddForm((v) => !v)}
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  background: siteConfig.primaryColor,
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.08)',
                }}
              >
                <Plus size={16} />
                {showAddForm ? 'Cancel Form' : 'Add New Landing Module'}
              </button>
            </div>

            {/* Add New Module Form */}
            {showAddForm && (
              <form
                onSubmit={handleAddModule}
                style={{
                  background: '#f8fafc',
                  border: `2px dashed ${siteConfig.primaryColor}`,
                  borderRadius: '14px',
                  padding: '20px',
                  marginBottom: '28px',
                }}
              >
                <h4 style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: 800, color: '#0f172a' }}>
                  Create New Landing Page Module
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px', color: '#475569' }}>
                      Module Title *
                    </label>
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g. Sports & Athletics"
                      required
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '13px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px', color: '#475569' }}>
                      Tag Badge
                    </label>
                    <input
                      type="text"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      placeholder="e.g. Campus Life"
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '13px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px', color: '#475569' }}>
                    Module Description
                  </label>
                  <textarea
                    rows={2}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Brief description of the module for visitors..."
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '13px',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  style={{
                    padding: '9px 20px',
                    borderRadius: '8px',
                    border: 'none',
                    background: siteConfig.primaryColor,
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Save & Publish Module
                </button>
              </form>
            )}

            {/* Modules Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
              {siteConfig.modules.map((m) => {
                const isEnabled = m.enabled !== false;
                return (
                  <div
                    key={m.id}
                    style={{
                      border: isEnabled ? '1px solid #e2e8f0' : '1px dashed #cbd5e1',
                      borderRadius: '14px',
                      padding: '20px',
                      background: isEnabled ? '#f8fafc' : '#f1f5f9',
                      opacity: isEnabled ? 1 : 0.65,
                    }}
                  >
                    {/* Card Actions Header */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '10px',
                          background: isEnabled ? '#dcfce7' : '#fee2e2',
                          color: isEnabled ? '#15803d' : '#b91c1c',
                          border: isEnabled ? '1px solid #bbf7d0' : '1px solid #fecaca',
                        }}
                      >
                        {isEnabled ? '● Visible on Landing' : '○ Hidden from Landing'}
                      </span>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            toggleModuleVisibility(m.id);
                            showToast(isEnabled ? `Hidden ${m.title} from landing page` : `Restored ${m.title} to landing page`);
                          }}
                          title={isEnabled ? 'Hide from landing page' : 'Show on landing page'}
                          style={{
                            padding: '5px 10px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                            background: '#ffffff',
                            color: '#475569',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: 600,
                          }}
                        >
                          {isEnabled ? <EyeOff size={14} /> : <Eye size={14} />}
                          {isEnabled ? 'Hide' : 'Show'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to delete "${m.title}" from the landing page?`)) {
                              deleteModuleConfig(m.id);
                              showToast(`Deleted ${m.title} module!`);
                            }
                          }}
                          title="Delete module from landing page"
                          style={{
                            padding: '5px 10px',
                            borderRadius: '6px',
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            color: '#dc2626',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: 600,
                          }}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </div>

                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px', color: '#475569' }}>
                        Tag Badge
                      </label>
                      <input
                        type="text"
                        value={m.tag}
                        onChange={(e) => {
                          updateModuleConfig(m.id, { tag: e.target.value });
                          showToast(`Updated tag for ${m.title}`);
                        }}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '13px',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>

                    <div style={{ marginBottom: '12px' }}>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px', color: '#475569' }}>
                        Module Title
                      </label>
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) => {
                          updateModuleConfig(m.id, { title: e.target.value });
                          showToast('Updated module title!');
                        }}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '13px',
                          fontWeight: 700,
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '4px', color: '#475569' }}>
                        Module Description
                      </label>
                      <textarea
                        rows={3}
                        value={m.desc}
                        onChange={(e) => {
                          updateModuleConfig(m.id, { desc: e.target.value });
                          showToast(`Updated description for ${m.title}`);
                        }}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #cbd5e1',
                          fontSize: '13px',
                          boxSizing: 'border-box',
                          fontFamily: 'inherit',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
