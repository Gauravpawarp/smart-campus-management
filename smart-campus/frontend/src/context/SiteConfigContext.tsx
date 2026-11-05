import React, { createContext, useContext, useState, useEffect } from 'react';

export interface LandingModuleConfig {
  id: string;
  title: string;
  desc: string;
  tag: string;
  enabled?: boolean;
}

export interface SiteConfig {
  isConfigured: boolean;
  systemName: string;
  systemTagline: string;
  logoUrl: string;
  heroBadgeText: string;
  heroTitleMain: string;
  heroTitleHighlight: string;
  heroSubtitle: string;
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  masterPasscode: string;
  instituteCode: string;
  modules: LandingModuleConfig[];
}

export const defaultSiteConfig: SiteConfig = {
  isConfigured: false,
  systemName: '',
  systemTagline: '',
  logoUrl: '',
  heroBadgeText: 'INSTITUTIONAL SMART CAMPUS MANAGEMENT',
  heroTitleMain: 'Unified Academic & Operational Platform',
  heroTitleHighlight: 'For Modern Educational Institutions',
  heroSubtitle: 'A single connected platform designed to streamline student administration, faculty scheduling, real-time attendance tracking, fee management, and campus security.',
  primaryColor: '#2563eb',
  accentColor: '#1d4ed8',
  fontFamily: 'Inter',
  masterPasscode: '',
  instituteCode: '',
  modules: [
    {
      id: 'academics',
      title: 'Academics & Timetable',
      desc: 'Manage departments, courses, faculty timetables, and publish examination results.',
      tag: 'Core Academic',
      enabled: true,
    },
    {
      id: 'attendance',
      title: 'Smart Attendance',
      desc: 'RFID and biometric hardware integration with instant low-attendance risk alerts.',
      tag: 'Real-Time Sync',
      enabled: true,
    },
    {
      id: 'fees',
      title: 'Fee Ledger & Razorpay',
      desc: 'Track student balances, generate invoices, and process online Razorpay payments.',
      tag: 'Finance & Accounts',
      enabled: true,
    },
    {
      id: 'ai',
      title: 'AI Campus Assistant',
      desc: 'RAG-powered conversational assistant for institutional FAQs and syllabus queries.',
      tag: 'Smart Helpdesk',
      enabled: true,
    },
    {
      id: 'campus',
      title: 'Hostel & Library',
      desc: 'Room allocation, hostel capacity tracking, book issuance, and library search.',
      tag: 'Campus Services',
      enabled: true,
    },
    {
      id: 'security',
      title: 'Role Security & Governance',
      desc: 'Multi-role authentication for Admin, HOD, Faculty, and Student users.',
      tag: 'Zero Trust Auth',
      enabled: true,
    },
  ],
};

const API_BASE = 'http://localhost:3000/api/site-config';
const STORAGE_KEY = 'smart_campus_site_config';

interface SiteConfigContextType {
  siteConfig: SiteConfig;
  updateSiteConfig: (newConfig: Partial<SiteConfig>) => void;
  updateModuleConfig: (id: string, updated: Partial<LandingModuleConfig>) => void;
  addModuleConfig: (newModule: LandingModuleConfig) => void;
  deleteModuleConfig: (id: string) => void;
  toggleModuleVisibility: (id: string) => void;
  resetToDefaults: () => void;
}

const SiteConfigContext = createContext<SiteConfigContextType | undefined>(undefined);

export const SiteConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...defaultSiteConfig, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn('Failed to load local config backup.', e);
    }
    return defaultSiteConfig;
  });

  // Load live site configuration from Backend Database on mount
  useEffect(() => {
    let isMounted = true;
    const fetchBackendConfig = async () => {
      try {
        const res = await fetch(API_BASE);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data && isMounted) {
            setSiteConfig((prev) => ({ ...prev, ...json.data }));
            localStorage.setItem(STORAGE_KEY, JSON.stringify(json.data));
          }
        }
      } catch {
        console.info('Backend DB connection offline, using cached local config.');
      }
    };
    fetchBackendConfig();
    return () => {
      isMounted = false;
    };
  }, []);

  // Sync state changes with DOM & local backup
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(siteConfig));
    } catch (e) {
      console.warn('Failed to persist site config locally.', e);
    }

    // Apply primary color to document root
    if (siteConfig.primaryColor) {
      document.documentElement.style.setProperty('--primary', siteConfig.primaryColor);
    }

    // Inject Google Fonts link dynamically if not present
    let fontLink = document.getElementById('dynamic-google-fonts') as HTMLLinkElement | null;
    if (!fontLink) {
      fontLink = document.createElement('link');
      fontLink.id = 'dynamic-google-fonts';
      fontLink.rel = 'stylesheet';
      fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Outfit:wght@300;400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&family=Roboto:wght@300;400;500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
      document.head.appendChild(fontLink);
    }

    // Apply font family globally
    const activeFont = siteConfig.fontFamily || 'Inter';
    const fontValue = `'${activeFont}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
    document.documentElement.style.setProperty('--font-main', fontValue);
    document.body.style.fontFamily = fontValue;
  }, [siteConfig]);

  // Helper function to push config changes directly to backend database
  const saveToBackend = async (newConfig: SiteConfig) => {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const token = localStorage.getItem('access_token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const savedPasscode = sessionStorage.getItem('dev_portal_passcode');
      if (savedPasscode) {
        headers['x-master-passcode'] = savedPasscode;
      }
      await fetch(API_BASE, {
        method: 'PUT',
        headers,
        body: JSON.stringify(newConfig),
      });
    } catch (e) {
      console.warn('Could not sync site config with backend DB.', e);
    }
  };

  const updateSiteConfig = (updated: Partial<SiteConfig>) => {
    setSiteConfig((prev) => {
      const next = { ...prev, ...updated };
      saveToBackend(next);
      return next;
    });
  };

  const updateModuleConfig = (id: string, updated: Partial<LandingModuleConfig>) => {
    setSiteConfig((prev) => {
      const next = {
        ...prev,
        modules: prev.modules.map((m) => (m.id === id ? { ...m, ...updated } : m)),
      };
      saveToBackend(next);
      return next;
    });
  };

  const addModuleConfig = (newModule: LandingModuleConfig) => {
    setSiteConfig((prev) => {
      const next = {
        ...prev,
        modules: [...prev.modules, { ...newModule, enabled: true }],
      };
      saveToBackend(next);
      return next;
    });
  };

  const deleteModuleConfig = (id: string) => {
    setSiteConfig((prev) => {
      const next = {
        ...prev,
        modules: prev.modules.filter((m) => m.id !== id),
      };
      saveToBackend(next);
      return next;
    });
  };

  const toggleModuleVisibility = (id: string) => {
    setSiteConfig((prev) => {
      const next = {
        ...prev,
        modules: prev.modules.map((m) => (m.id === id ? { ...m, enabled: m.enabled === false ? true : false } : m)),
      };
      saveToBackend(next);
      return next;
    });
  };

  const resetToDefaults = () => {
    setSiteConfig(defaultSiteConfig);
    try {
      localStorage.removeItem(STORAGE_KEY);
      fetch(`${API_BASE}/reset`, { method: 'POST' }).catch(() => {});
    } catch (e) {
      console.warn('Failed to reset backend site config.', e);
    }
  };

  return (
    <SiteConfigContext.Provider
      value={{
        siteConfig,
        updateSiteConfig,
        updateModuleConfig,
        addModuleConfig,
        deleteModuleConfig,
        toggleModuleVisibility,
        resetToDefaults,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
};

export const useSiteConfig = () => {
  const context = useContext(SiteConfigContext);
  if (!context) {
    throw new Error('useSiteConfig must be used within a SiteConfigProvider');
  }
  return context;
};
