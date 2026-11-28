import {
  createContext,
  useContext,
  useEffect,
  useId,
  useState,
  type ReactNode,
  type PropsWithChildren,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
} from 'react';
import { apiClient, errorMessage } from '../../api/client';

export const RevisionContext = createContext({ revision: 0, changed: () => {} });
export interface Load<T> {
  data?: T;
  error?: string;
  loading: boolean;
}
export function useData<T>(path?: string): Load<T> {
  const { revision } = useContext(RevisionContext);
  const [state, setState] = useState<Load<T> & { path?: string }>({ loading: !!path });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    setState((old) => ({ data: old.path === path ? old.data : undefined, path, loading: true }));
    apiClient
      .get<T>(path, { signal: controller.signal })
      .then((r) => {
        if (!controller.signal.aborted) setState({ path, data: r.data, loading: false });
      })
      .catch((e) => {
        if (!controller.signal.aborted) setState({ path, error: errorMessage(e), loading: false });
      });
    return () => controller.abort();
  }, [path, revision]);
  return path && state.path === path ? state : { loading: !!path };
}
export function Status({ loads }: { loads: Load<unknown>[] }) {
  const errors = [...new Set(loads.flatMap((l) => (l.error ? [l.error] : [])))];
  const { changed } = useContext(RevisionContext);
  if (errors.length)
    return (
      <div className="notice error" role="alert">
        {errors.join(' · ')}{' '}
        <button type="button" onClick={changed}>
          Retry
        </button>
      </div>
    );
  return loads.some((l) => l.loading) ? (
    <p className="loading" role="status">
      Loading campus records…
    </p>
  ) : null;
}
export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="work-panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
export function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}
export interface Option {
  value: string;
  label: string;
}
export function Select({
  label,
  options,
  placeholder = 'Choose…',
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: Option[]; placeholder?: string }) {
  const labelId = useId();
  return (
    <label className="field">
      <span id={labelId}>{label}</span>
      <select {...props} aria-labelledby={labelId}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Table({
  headers,
  rows,
  empty = 'No records yet.',
}: {
  headers: string[];
  rows: ReactNode[][];
  empty?: string;
}) {
  const [page, setPage] = useState(0);
  const size = 20,
    start = Math.min(page, Math.max(0, Math.ceil(rows.length / size) - 1)) * size;
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <>
      <div className="table-scroll" tabIndex={0} aria-label={headers.join(', ')}>
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th scope="col" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(start, start + size).map((row, i) => (
              <tr key={start + i}>
                {row.map((v, j) => (
                  <td key={j}>{v ?? '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > size && (
        <div className="pager">
          <button disabled={!start} onClick={() => setPage(start / size - 1)}>
            Previous
          </button>
          <span>
            {start + 1}–{Math.min(start + size, rows.length)} of {rows.length}
          </span>
          <button disabled={start + size >= rows.length} onClick={() => setPage(start / size + 1)}>
            Next
          </button>
        </div>
      )}
    </>
  );
}
export function TaskForm({
  title,
  submit,
  run,
  children,
  reset = true,
  disabled = false,
}: {
  title?: string;
  submit: string;
  run: (f: FormData) => Promise<unknown>;
  reset?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(''),
    [error, setError] = useState('');
  const { changed } = useContext(RevisionContext);
  return (
    <form
      className="task-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget;
        setBusy(true);
        setMessage('');
        setError('');
        try {
          const result = await run(new FormData(form));
          if (reset) form.reset();
          setMessage(typeof result === 'string' ? result : 'Saved.');
          changed();
        } catch (e) {
          setError(errorMessage(e));
        } finally {
          setBusy(false);
        }
      }}
    >
      {title && <h3>{title}</h3>}
      <fieldset disabled={busy}>
        <div className="field-grid">{children}</div>
        <button type="submit" className="work-primary" disabled={busy || disabled}>
          {busy ? 'Saving…' : submit}
        </button>
      </fieldset>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
    </form>
  );
}
export function Action({ children, run }: PropsWithChildren<{ run: () => Promise<unknown> }>) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const { changed } = useContext(RevisionContext);
  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setError('');
          setBusy(true);
          try {
            await run();
            changed();
          } catch (e) {
            setError(errorMessage(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Working…' : children}
      </button>
      {error && (
        <span role="alert" className="notice error">
          {error}
        </span>
      )}
    </>
  );
}
export const val = (f: FormData, key: string) => String(f.get(key) ?? '').trim();
export interface Person {
  id: string;
  fullName: string;
  role: string;
  department: string | null;
  studentId?: string | null;
  email?: string;
}
export const personOptions = (people: Person[] = []) =>
  people.map((p) => ({
    value: p.id,
    label: p.fullName + (p.studentId ? ' · ' + p.studentId : p.department ? ' · ' + p.department : ''),
  }));
export const money = (n: number | string) =>
  Number(n).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
export const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const words = (values: string[]) => values.map((value) => ({ value, label: value }));
