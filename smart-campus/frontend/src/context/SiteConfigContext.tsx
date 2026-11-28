import { createContext, useContext, useState, useEffect, useCallback, type PropsWithChildren } from 'react';
import { apiClient, errorMessage } from '../api/client';
import { defaultSiteConfig, type SiteConfig } from '../../../backend/src/lib/branding';
export { defaultSiteConfig, type SiteConfig };
interface ConfigContext {
  siteConfig: SiteConfig;
  loading: boolean;
  error: string;
  reload: () => Promise<void>;
  save: (patch: Partial<SiteConfig> & { masterPasscode?: string }, passcode?: string) => Promise<void>;
}
const SiteConfigContext = createContext<ConfigContext | null>(null);
export function SiteConfigProvider({ children }: PropsWithChildren) {
  const [siteConfig, set] = useState(defaultSiteConfig);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    try {
      const r = await apiClient.get('/site-config');
      set(r.data.data);
      setError('');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
    const onFocus = () => void reload();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [reload]);
  useEffect(() => {
    const style = document.documentElement.style;
    const [red, green, blue] = [1, 3, 5]
      .map((i) => parseInt(siteConfig.primaryColor.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    style.setProperty('--brand-ink', red * 0.2126 + green * 0.7152 + blue * 0.0722 > 0.179 ? '#000' : '#fff');
    style.setProperty('--primary', siteConfig.primaryColor);
    style.setProperty('--primary-hover', siteConfig.accentColor);
    style.setProperty('--font-main', siteConfig.fontFamily + ', system-ui, sans-serif');
    style.setProperty('--font-heading', siteConfig.fontFamily + ', system-ui, sans-serif');
    document.title = (siteConfig.systemName || 'Smart Campus') + ' | Campus portal';
  }, [siteConfig]);
  async function save(patch: Partial<SiteConfig> & { masterPasscode?: string }, passcode?: string) {
    const r = await apiClient.put('/site-config', patch, {
      headers: passcode ? { 'x-master-passcode': passcode } : {},
    });
    set(r.data.data);
  }
  return (
    <SiteConfigContext.Provider value={{ siteConfig, loading, error, reload, save }}>
      {children}
    </SiteConfigContext.Provider>
  );
}
export function useSiteConfig() {
  const state = useContext(SiteConfigContext);
  if (!state) throw new Error('Missing site configuration context');
  return state;
}
