import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient, campusCode, switchCampus, errorMessage } from '../api/client';
import { useSiteConfig, defaultSiteConfig, type SiteConfig } from '../context/SiteConfigContext';
import { useAuth } from '../context/AuthContext';
import { CampusChooser } from './LoginPage';
import { Documents } from '../components/workspace/Management';
import { Field, Panel, TaskForm, val } from '../components/workspace/Controls';

function BrandingFields({ config }: { config: SiteConfig }) {
  return (
    <>
      <Field
        label="Institution name"
        name="systemName"
        defaultValue={config.systemName}
        required
        maxLength={255}
      />
      <Field label="Tagline" name="systemTagline" defaultValue={config.systemTagline} />
      <Field label="Logo URL" name="logoUrl" defaultValue={config.logoUrl} placeholder="https://…" />
      <Field
        label="Upload logo (PNG, JPEG or WebP)"
        name="logo"
        type="file"
        accept="image/png,image/jpeg,image/webp"
      />
      <Field label="Primary colour" name="primaryColor" type="color" defaultValue={config.primaryColor} />
      <Field label="Accent colour" name="accentColor" type="color" defaultValue={config.accentColor} />
      <Field label="Font family" name="fontFamily" defaultValue={config.fontFamily} required />
      <Field label="Portal heading" name="heroTitleMain" defaultValue={config.heroTitleMain} />
      <Field label="Heading highlight" name="heroTitleHighlight" defaultValue={config.heroTitleHighlight} />
      <Field label="Heading label" name="heroBadgeText" defaultValue={config.heroBadgeText} />
      <label className="field full-width">
        <span>Portal introduction</span>
        <textarea name="heroSubtitle" rows={2} defaultValue={config.heroSubtitle} />
      </label>
    </>
  );
}
async function branding(f: FormData) {
  let logoUrl = val(f, 'logoUrl');
  const photo = f.get('logo');
  if (photo instanceof File && photo.size) {
    if (photo.size > 700000 || !['image/png', 'image/jpeg', 'image/webp'].includes(photo.type))
      throw new Error('Choose a PNG, JPEG or WebP smaller than 700 KB');
    logoUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error('Unable to read logo'));
      r.readAsDataURL(photo);
    });
  }
  return {
    systemName: val(f, 'systemName'),
    systemTagline: val(f, 'systemTagline'),
    logoUrl,
    primaryColor: val(f, 'primaryColor'),
    accentColor: val(f, 'accentColor'),
    fontFamily: val(f, 'fontFamily'),
    heroTitleMain: val(f, 'heroTitleMain'),
    heroTitleHighlight: val(f, 'heroTitleHighlight'),
    heroBadgeText: val(f, 'heroBadgeText'),
    heroSubtitle: val(f, 'heroSubtitle'),
  };
}
function Setup() {
  return (
    <Panel title="Set up an institution">
      <p>
        The server operator supplies the setup key. This form creates the institution and its first
        administrator together.
      </p>
      <TaskForm
        submit="Create institution"
        reset={false}
        run={async (f) => {
          const instituteCode = val(f, 'instituteCode').toUpperCase();
          await apiClient.post('/site-config/setup', {
            ...(await branding(f)),
            instituteCode,
            setupKey: val(f, 'setupKey'),
            masterPasscode: String(f.get('passcode')),
            admin: { email: val(f, 'email'), fullName: val(f, 'name'), password: String(f.get('password')) },
            modules: defaultSiteConfig.modules.map((m) => ({ ...m, enabled: f.has('mod-' + m.id) })),
          });
          switchCampus(instituteCode, '/login');
          return 'Institution created.';
        }}
      >
        <Field
          label="Institution code"
          name="instituteCode"
          pattern="(?:[a-zA-Z0-9_]|-)+"
          maxLength={50}
          defaultValue={campusCode === 'DEFAULT' ? '' : campusCode}
          required
        />
        <Field label="Server setup key" name="setupKey" type="password" required autoComplete="off" />
        <Field label="Administrator name" name="name" required />
        <Field label="Administrator email" name="email" type="email" required />
        <Field
          label="Administrator password"
          name="password"
          type="password"
          minLength={8}
          required
          autoComplete="new-password"
        />
        <Field
          label="Institution master passcode"
          name="passcode"
          type="password"
          minLength={8}
          required
          autoComplete="new-password"
        />
        <BrandingFields config={{ ...defaultSiteConfig, systemName: '' }} />
        <div className="full-width">
          <h3>Enabled modules</h3>
          <div className="check-list">
            {defaultSiteConfig.modules.filter((m) => m.id !== 'ai').map((m) => (
              <label key={m.id}>
                <input type="checkbox" name={'mod-' + m.id} defaultChecked />
                {m.title}
              </label>
            ))}
          </div>
        </div>
      </TaskForm>
    </Panel>
  );
}

function Settings({ passcode, onPasscode }: { passcode: string; onPasscode: (v: string) => void }) {
  const { siteConfig, save } = useSiteConfig();
  const { user } = useAuth();
  const [modules, setModules] = useState(siteConfig.modules);
  const [newTitle, setTitle] = useState('');
  const policy = siteConfig.academicPolicy;
  return (
    <>
      <Panel title="Branding and portal">
        <TaskForm
          submit="Save branding"
          reset={false}
          run={async (f) => {
            await save(await branding(f), passcode);
            return 'Branding saved.';
          }}
        >
          <BrandingFields config={siteConfig} />
        </TaskForm>
        <p>
          <Link to={'/landing?institute=' + encodeURIComponent(siteConfig.instituteCode)}>
            View your public portal
          </Link>
        </p>
      </Panel>
      <Panel title="Module settings">
        <TaskForm
          submit="Save modules"
          reset={false}
          run={async () => {
            await save({ modules }, passcode);
            return 'Module settings saved.';
          }}
        >
          <div className="full-width">
            {modules.map((m, i) => {
              function change(fields: Partial<typeof m>) {
                setModules((rows) => rows.map((row, n) => (i === n ? { ...row, ...fields } : row)));
              }
              return (
                <div className="module-edit" key={m.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={m.enabled}
                      onChange={(e) => change({ enabled: e.target.checked })}
                    />{' '}
                    Enable {m.title}
                  </label>
                  <details>
                    <summary>Edit listing</summary>
                    <div className="field-grid">
                      <Field
                        label="Display name"
                        value={m.title}
                        required
                        onChange={(e) => change({ title: e.target.value })}
                      />
                      <Field
                        label="Description"
                        value={m.desc}
                        onChange={(e) => change({ desc: e.target.value })}
                      />
                      <Field
                        label="Category"
                        value={m.tag}
                        onChange={(e) => change({ tag: e.target.value })}
                      />
                    </div>
                    {!defaultSiteConfig.modules.some((s) => s.id === m.id) && (
                      <button
                        type="button"
                        onClick={() => setModules((rows) => rows.filter((r) => r.id !== m.id))}
                      >
                        Remove listing
                      </button>
                    )}
                  </details>
                </div>
              );
            })}
            <div className="campus-chooser">
              <Field
                label="Additional public listing"
                value={newTitle}
                onChange={(e) => setTitle(e.target.value)}
              />
              <button
                type="button"
                disabled={!newTitle.trim()}
                onClick={() => {
                  setModules((ms) => [
                    ...ms,
                    { id: crypto.randomUUID(), title: newTitle.trim(), desc: '', tag: '', enabled: true },
                  ]);
                  setTitle('');
                }}
              >
                Add listing
              </button>
            </div>
          </div>
        </TaskForm>
      </Panel>
      <Panel title="Academic policy">
        <TaskForm
          submit="Save policy"
          reset={false}
          run={async (f) => {
            const gradeBands = val(f, 'bands')
              .split(',')
              .map((pair) => {
                const parts = pair.trim().split('=');
                if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim())
                  throw new Error('Enter grade bands as minimum=grade, separated by commas');
                return { min: Number(parts[0]), grade: parts[1].trim() };
              });
            await save(
              {
                academicPolicy: {
                  timeZone: val(f, 'zone'),
                  passMark: Number(val(f, 'pass')),
                  gradeBands,
                  lateCountsAsPresent: f.has('late'),
                  excludeExcused: f.has('excused'),
                },
              },
              passcode,
            );
            return 'Academic policy saved.';
          }}
        >
          <Field label="Campus time zone" name="zone" defaultValue={policy.timeZone} required />
          <Field
            label="Exam pass mark (%)"
            name="pass"
            type="number"
            step=".01"
            min={0}
            max={100}
            defaultValue={policy.passMark}
            required
          />
          <Field
            label="Grade bands (minimum=grade)"
            name="bands"
            defaultValue={policy.gradeBands.map((b) => b.min + '=' + b.grade).join(', ')}
            required
          />
          <div className="check-list">
            <label>
              <input name="late" type="checkbox" defaultChecked={policy.lateCountsAsPresent} /> Count late as
              present
            </label>
            <label>
              <input name="excused" type="checkbox" defaultChecked={policy.excludeExcused} /> Exclude excused
              sessions from the denominator
            </label>
          </div>
        </TaskForm>
      </Panel>
      <Panel title="Master passcode">
        <TaskForm
          submit="Change passcode"
          run={async (f) => {
            const next = String(f.get('newPasscode'));
            await save({ masterPasscode: next }, passcode);
            if (passcode) onPasscode(next);
            return 'Passcode updated.';
          }}
        >
          <Field
            label="New master passcode"
            type="password"
            name="newPasscode"
            minLength={8}
            autoComplete="new-password"
            required
          />
        </TaskForm>
      </Panel>
      {user?.role === 'admin' && siteConfig.modules.some((m) => m.id === 'ai' && m.enabled) && <Documents />}
    </>
  );
}
export function DevAdminPage() {
  const { siteConfig, loading, error, reload } = useSiteConfig(),
    { user } = useAuth();
  const [passcode, setPasscode] = useState(''),
    [newCampus, setNew] = useState(false);
  const authorized = user?.role === 'admin' || !!passcode;
  return (
    <main className="workspace settings">
      <header className="workspace-heading">
        <div>
          <h1>Institution settings</h1>
          <p>{siteConfig.systemName}</p>
        </div>
        <Link to="/login">{user ? 'Campus dashboard' : 'Sign in'}</Link>
      </header>
      {error ? (
        <p role="alert" className="notice error">
          {error} <button onClick={() => void reload()}>Retry</button>
        </p>
      ) : loading ? (
        <p role="status">Loading institution…</p>
      ) : (
        <>
          <Panel title="Select institution">
            <CampusChooser path="/admin" />
            {siteConfig.instituteCode && (
              <button className="link-button" onClick={() => setNew((v) => !v)}>
                {newCampus ? 'Return to this institution' : 'Set up another institution'}
              </button>
            )}
          </Panel>
          {newCampus || !siteConfig.instituteCode ? (
            <Setup />
          ) : authorized ? (
            <Settings key={siteConfig.instituteCode} passcode={passcode} onPasscode={setPasscode} />
          ) : (
            <Panel title="Unlock settings">
              <p>Sign in as an administrator or enter this institution’s master passcode.</p>
              <TaskForm
                submit="Unlock settings"
                run={async (f) => {
                  const value = String(f.get('passcode'));
                  try {
                    await apiClient.post('/site-config/verify-passcode', { passcode: value });
                    setPasscode(value);
                  } catch (e) {
                    throw new Error(errorMessage(e));
                  }
                }}
              >
                <Field label="Master passcode" name="passcode" type="password" required autoComplete="off" />
              </TaskForm>
            </Panel>
          )}
        </>
      )}
    </main>
  );
}
