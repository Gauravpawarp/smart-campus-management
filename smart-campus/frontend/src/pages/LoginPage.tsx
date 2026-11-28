import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSiteConfig } from '../context/SiteConfigContext';
import { campusCode, switchCampus, errorMessage } from '../api/client';
import { Field, Select, val, words } from '../components/workspace/Controls';

export function CampusChooser({ path }: { path?: string }) {
  return (
    <form
      className="campus-chooser"
      onSubmit={(e) => {
        e.preventDefault();
        switchCampus(val(new FormData(e.currentTarget), 'code'), path);
      }}
    >
      <Field
        label="Institution code"
        name="code"
        required
        pattern="(?:[a-zA-Z0-9_]|-)+"
        maxLength={50}
        defaultValue={campusCode === 'DEFAULT' ? '' : campusCode}
      />
      <button type="submit">Open institution</button>
    </form>
  );
}
export function LoginPage() {
  const { login, register } = useAuth(),
    { siteConfig, loading, error } = useSiteConfig();
  const [signup, setSignup] = useState(false),
    [busy, setBusy] = useState(false),
    [warning, setWarning] = useState(''),
    [notice, setNotice] = useState('');
  return (
    <main className="workspace narrow">
      <header className="workspace-heading">
        <h1>{signup ? 'Request a campus account' : 'Sign in'}</h1>
        <p>
          {siteConfig.isConfigured ? siteConfig.systemName : 'Choose your institution to access the portal.'}
        </p>
      </header>
      <section className="work-panel">
        <CampusChooser path="/login" />
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
        {loading ? (
          <p role="status">Loading institution…</p>
        ) : siteConfig.instituteCode && !error ? (
          <form
            key={String(signup)}
            className="task-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setBusy(true);
              setWarning('');
              setNotice('');
              try {
                if (signup) {
                  await register({
                    email: val(f, 'email'),
                    password: f.get('password'),
                    fullName: val(f, 'fullName'),
                    department: val(f, 'department'),
                    role: val(f, 'role'),
                    studentId: val(f, 'studentId') || undefined,
                  });
                  setSignup(false);
                  setNotice(
                    'Request submitted. Your campus administrator or department head can approve it.',
                  );
                } else await login(val(f, 'email'), String(f.get('password')));
              } catch (e) {
                setWarning(errorMessage(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            <fieldset disabled={busy}>
              <div className="field-grid">
                {signup && (
                  <>
                    <Field label="Full name" name="fullName" autoComplete="name" required />
                    <Select
                      label="Role"
                      name="role"
                      required
                      defaultValue="student"
                      options={words(['student', 'teacher', 'faculty', 'hod', 'staff'])}
                    />
                    <Field label="Department" name="department" required />
                    <Field label="Student roll number (if applicable)" name="studentId" />
                  </>
                )}
                <Field label="Email" name="email" type="email" autoComplete="username" required />
                <Field
                  label="Password"
                  name="password"
                  type="password"
                  autoComplete={signup ? 'new-password' : 'current-password'}
                  minLength={signup ? 8 : 1}
                  required
                />
              </div>
              <button className="work-primary" type="submit">
                {busy ? 'Please wait…' : signup ? 'Submit registration' : 'Sign in'}
              </button>
            </fieldset>
          </form>
        ) : (
          <p className="empty">
            Enter a configured campus code above or <Link to="/admin">set up an institution</Link>.
          </p>
        )}
        {warning && (
          <p className="notice error" role="alert">
            {warning}
          </p>
        )}
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {siteConfig.instituteCode && (
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setSignup(!signup);
              setWarning('');
              setNotice('');
            }}
          >
            {signup ? 'Return to sign in' : 'Request an account'}
          </button>
        )}
      </section>
    </main>
  );
}
