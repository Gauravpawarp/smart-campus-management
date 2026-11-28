import { Link } from 'react-router-dom';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useAuth } from '../context/AuthContext';
export function Navbar() {
  const { siteConfig } = useSiteConfig(),
    { user, logout } = useAuth();
  return (
    <header className="portal-bar">
      <Link to="/landing" className="public-brand">
        {siteConfig.logoUrl && <img src={siteConfig.logoUrl} width="36" height="36" alt="" />}
        <strong>{siteConfig.systemName || 'Smart Campus'}</strong>
      </Link>
      <div className="actions">{user && <button onClick={logout}>Sign out</button>}</div>
    </header>
  );
}
