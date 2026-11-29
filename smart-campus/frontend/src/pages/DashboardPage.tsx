import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, type Role } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AiChatWidget } from '../components/AiChatWidget';
import { Academics } from '../components/workspace/Academics';
import { Attendance } from '../components/workspace/Attendance';
import { Fees } from '../components/workspace/Fees';
import { Hostel, Library } from '../components/workspace/Facilities';
import { Analytics, Documents, People } from '../components/workspace/Management';
import { RevisionContext } from '../components/workspace/Controls';

const tabs: { id: string; name: string; roles: Role[]; view: React.ComponentType }[] = [
  { id: 'people', name: 'People', roles: ['admin', 'hod'], view: People },
  { id: 'ai', name: 'AI documents', roles: ['admin'], view: Documents },
  {
    id: 'academics',
    name: 'Academics',
    roles: ['student', 'teacher', 'faculty', 'hod', 'admin'],
    view: Academics,
  },
  {
    id: 'attendance',
    name: 'Attendance',
    roles: ['student', 'teacher', 'faculty', 'admin'],
    view: Attendance,
  },
  { id: 'fees', name: 'Fees', roles: ['student', 'admin'], view: Fees },
  { id: 'hostel', name: 'Hostel', roles: ['student', 'admin'], view: Hostel },
  {
    id: 'library',
    name: 'Library',
    roles: ['student', 'teacher', 'faculty', 'admin', 'hod', 'staff'],
    view: Library,
  },
  { id: 'analytics', name: 'Analytics', roles: ['admin', 'hod', 'faculty'], view: Analytics },
];
export function DashboardPage() {
  const { user } = useAuth(),
    { siteConfig, error, reload } = useSiteConfig();
  const [selected, setSelected] = useState(''),
    [revision, setRevision] = useState(0);
  const enabled = (id: string) => siteConfig.modules.some((m) => m.id === id && m.enabled);
  const allowed = tabs.filter((t) => t.roles.includes(user!.role) && (t.id === 'people' || enabled(t.id)));
  const active = allowed.find((t) => t.id === selected) ?? allowed[0],
    View = active?.view;
  return (
    <RevisionContext.Provider value={{ revision, changed: () => setRevision((v) => v + 1) }}>
      <main className="workspace">
        <header className="workspace-heading">
          <div>
            <p className="role-label">
              {user!.role.toUpperCase()}
              {user!.department ? ' · ' + user!.department : ''}
            </p>
            <h1>Campus dashboard</h1>
            <p>
              {user!.fullName} · {siteConfig.systemName}
            </p>
          </div>
          {user!.role === 'admin' && (
            <Link className="work-link" to="/admin">
              Institution settings
            </Link>
          )}
        </header>
        {error && (
          <p role="alert" className="notice error">
            {error} <button onClick={() => void reload()}>Retry</button>
          </p>
        )}
        <nav className="work-tabs" aria-label="Campus modules">
          {allowed.map((t) => (
            <button
              key={t.id}
              aria-current={active?.id === t.id ? 'page' : undefined}
              onClick={() => setSelected(t.id)}
            >
              {t.name}
            </button>
          ))}
        </nav>
        {View ? (
          <View key={active.id} />
        ) : (
          <p className="empty">Your institution has no dashboard modules enabled for this role.</p>
        )}
        {enabled('ai') && <AiChatWidget />}
      </main>
    </RevisionContext.Provider>
  );
}
