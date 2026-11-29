import { useState } from 'react';
import { parse } from 'csv-parse/browser/esm/sync';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { apiClient, errorMessage } from '../../api/client';
import {
  Field,
  Select,
  Panel,
  Table,
  Status,
  TaskForm,
  Action,
  useData,
  val,
  words,
  money,
  type Person,
} from './Controls';

export function People() {
  const { user } = useAuth(),
    hod = user!.role === 'hod';
  const { siteConfig } = useSiteConfig();
  const pending = useData<{ pendingUsers: Person[] }>('/auth/pending-users'),
    directory = useData<{ people: Person[] }>('/auth/directory');
  const [csv, setCsv] = useState(''),
    [credentials, setCredentials] = useState<{ email: string; password: string }[]>([]),
    [error, setError] = useState('');
  async function importStudents() {
    const allowed = ['fullName', 'email', 'department', 'studentId', 'rfidCardId', 'password'];
    const students = parse(csv, {
      bom: true,
      trim: true,
      skip_empty_lines: true,
      columns: (headers: string[]) => {
        if (
          !headers.includes('email') ||
          !headers.includes('fullName') ||
          headers.some((h) => !allowed.includes(h)) ||
          new Set(headers).size !== headers.length
        )
          throw new Error(
            'Use fullName and email once each. Optional columns are department, studentId, rfidCardId and password.',
          );
        return headers;
      },
    }) as Record<string, string>[];
    const r = await apiClient.post('/auth/import-students', {
      students: students.map((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v !== ''))),
    });
    setCredentials(r.data.credentials);
    setCsv('');
    return r.data.importedCount + ' students imported.';
  }
  return (
    <>
      <Status loads={[pending, directory]} />
      <Panel title="Pending approvals">
        <Table
          headers={['Name', 'Email', 'Department', 'Requested role', 'Decision']}
          rows={(pending.data?.pendingUsers ?? []).map((p) => [
            p.fullName,
            p.email,
            p.department,
            p.role,
            <div className="actions">
              {(['approve', 'reject'] as const).map((action) => (
                <Action
                  key={action}
                  run={() => apiClient.post('/auth/approve-user', { userId: p.id, action })}
                >
                  {action === 'approve' ? 'Approve' : 'Reject'}
                </Action>
              ))}
            </div>,
          ])}
          empty="No registrations are awaiting your approval."
        />
      </Panel>
      <Panel title="Campus accounts">
        <TaskForm
          title="Create an approved account"
          submit="Create account"
          run={(f) =>
            apiClient.post('/auth/create-user', {
              fullName: val(f, 'name'),
              email: val(f, 'email'),
              role: val(f, 'role'),
              department: hod ? user!.department : val(f, 'dept') || undefined,
              password: String(f.get('password')),
              studentId: val(f, 'roll') || undefined,
              rfidCardId: val(f, 'badge') || undefined,
            })
          }
        >
          <Field label="Full name" name="name" required />
          <Field label="Email" name="email" type="email" required />
          <Select
            label="Role"
            name="role"
            defaultValue="student"
            required
            options={words(
              hod
                ? ['student', 'teacher', 'faculty', 'staff']
                : ['student', 'teacher', 'faculty', 'staff', 'hod'],
            )}
          />
          <Field label="Department" name="dept" readOnly={hod} defaultValue={user?.department ?? ''} />
          <Field
            label="Initial password"
            name="password"
            type="password"
            minLength={8}
            autoComplete="new-password"
            required
          />
          <Field label="Roll number (students)" name="roll" />
          <Field label="RFID badge (students)" name="badge" />
        </TaskForm>
        {siteConfig.modules.some((m) => m.id === 'attendance' && m.enabled) && (
          <TaskForm
            title="Assign a student badge"
            submit="Assign badge"
            run={(f) =>
              apiClient.put('/auth/students/' + val(f, 'student') + '/badge', { rfidCardId: val(f, 'badge') })
            }
          >
            <Select
              label="Student account"
              name="student"
              required
              options={(directory.data?.people ?? [])
                .filter((p) => p.role === 'student')
                .map((p) => ({ value: p.id, label: p.fullName + (p.studentId ? ' · ' + p.studentId : '') }))}
            />
            <Field label="Badge identifier" name="badge" maxLength={80} required />
          </TaskForm>
        )}
        <Table
          headers={['Name', 'Role', 'Department', 'Roll number']}
          rows={(directory.data?.people ?? []).map((p) => [p.fullName, p.role, p.department, p.studentId])}
        />
      </Panel>
      <Panel title="Import students">
        <p>
          Include <code>fullName,email</code> in the header. Optional columns are{' '}
          <code>department,studentId,rfidCardId,password</code>. Each import accepts up to 500 students.
        </p>
        <TaskForm submit="Import students" disabled={!csv.trim()} run={importStudents}>
          <Field
            label="CSV file"
            type="file"
            accept=".csv,text/csv"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              setError('');
              if (file) {
                try {
                  if (file.size > 1000000) throw new Error('Choose a CSV smaller than 1 MB');
                  setCsv(await file.text());
                } catch (e) {
                  setError(errorMessage(e));
                }
              }
            }}
          />
          <label className="field full-width">
            <span>Student CSV</span>
            <textarea
              name="csv"
              rows={5}
              value={csv}
              placeholder="fullName,email,department,studentId"
              onChange={(e) => setCsv(e.target.value)}
              required
            />
          </label>
        </TaskForm>
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
        {credentials.length > 0 && (
          <>
            <h3>Initial passwords</h3>
            <p>Share each password privately with its student. This list is shown once.</p>
            <Table
              headers={['Student email', 'Initial password']}
              rows={credentials.map((item) => [item.email, item.password])}
            />
            <button onClick={() => setCredentials([])}>Dismiss passwords</button>
          </>
        )}
      </Panel>
    </>
  );
}
interface Risk {
  name: string;
  studentId: string | null;
  department: string | null;
  attendanceRate: string | null;
  meanScore: number | null;
  reasons: string[];
}
interface Trend {
  course: string;
  semester: string;
  month: string;
  percentage: string | null;
  total: number;
}
interface Finance {
  totalInvoiced: string;
  totalCollected: string;
  totalOutstanding: string;
  overdueAmount: string;
}
export function Analytics() {
  const { user } = useAuth();
  const risk = useData<{ flaggedStudents: Risk[]; passMark: number }>('/analytics/dropout-risk'),
    trend = useData<{ sectionTrends: Trend[] }>('/analytics/attendance-trends');
  const fees = useData<Finance>(user!.role === 'admin' ? '/analytics/fee-report' : undefined);
  return (
    <>
      <Status loads={[risk, trend, fees]} />
      <Panel title="Students needing follow-up">
        {risk.data && (
          <p>
            Attendance below 75% or a mean exam score below {risk.data.passMark}%. Students with no recorded
            evidence are excluded.
          </p>
        )}
        <Table
          headers={['Student', 'Department', 'Attendance', 'Mean score', 'Reason']}
          rows={(risk.data?.flaggedStudents ?? []).map((r) => [
            r.name,
            r.department,
            r.attendanceRate,
            r.meanScore,
            r.reasons.join(' · '),
          ])}
          empty="No students meet the risk thresholds in your scope."
        />
      </Panel>
      <Panel title="Section attendance trends">
        <Table
          headers={['Month', 'Course', 'Term', 'Counted attendance records', 'Attendance']}
          rows={(trend.data?.sectionTrends ?? []).map((r) => [
            r.month,
            r.course,
            r.semester,
            r.total,
            r.percentage,
          ])}
        />
      </Panel>
      {fees.data && (
        <Panel title="Fee collection">
          <dl className="summary-list">
            {[
              ['Invoiced', fees.data.totalInvoiced],
              ['Collected', fees.data.totalCollected],
              ['Outstanding', fees.data.totalOutstanding],
              ['Overdue', fees.data.overdueAmount],
            ].map(([label, v]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{money(v)}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      )}
    </>
  );
}
interface DocumentRecord {
  title: string;
  sourceModule: string;
  chunks: number;
  sourceId: string | null;
  pendingId: string | null;
  documentId?: string;
  originalFileName?: string;
}
export function Documents() {
  const data = useData<{ documents: DocumentRecord[] }>('/ai/documents');
  const [content, setContent] = useState(''),
    [fileError, setFileError] = useState('');
  return (
    <>
      <Status loads={[data]} />
      <Panel title="Chatbot knowledge base">
        <p>Upload campus PDFs or index text so the assistant can answer questions using institution-approved material.</p>
        <TaskForm
          title="Upload a PDF"
          submit="Upload and index PDF"
          run={async (f) => {
            const file = f.get('file');
            if (!(file instanceof File)) throw new Error('Select one PDF file to upload');
            if (file.size > 10 * 1024 * 1024) throw new Error('PDF files must be 10 MB or smaller');
            const form = new FormData();
            form.set('sourceModule', val(f, 'pdfModule'));
            form.set('title', val(f, 'pdfTitle'));
            form.set('file', file);
            const r = await apiClient.post('/ai/documents', form);
            return r.data.document.chunks + ' passages indexed from the PDF.';
          }}
        >
          <Field label="Document title" name="pdfTitle" required maxLength={255} />
          <Select
            label="Document type"
            name="pdfModule"
            defaultValue="policy"
            options={words(['policy', 'course', 'timetable', 'fee'])}
            required
          />
          <Field
            label="PDF file (one per upload)"
            name="file"
            type="file"
            accept=".pdf,application/pdf"
            required
          />
          <p className="full-width">Maximum 10 MB and 120,000 extractable characters. Scanned PDFs require OCR first.</p>
        </TaskForm>
        <TaskForm
          title="Index a document"
          submit="Index document"
          run={async (f) => {
            const r = await apiClient.post('/ai/index', {
              sourceModule: val(f, 'module'),
              title: val(f, 'title'),
              content,
            });
            setContent('');
            return r.data.document.chunks + ' passages indexed.';
          }}
        >
          <Field label="Document title" name="title" required maxLength={255} />
          <Select
            label="Document type"
            name="module"
            defaultValue="policy"
            options={words(['policy', 'course', 'timetable', 'fee'])}
            required
          />
          <Field
            label="Text file (optional)"
            type="file"
            accept=".txt,.md,text/plain"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                try {
                  if (file.size > 480000) throw new Error('The document exceeds the 120,000-character limit');
                  const text = await file.text();
                  if (text.length > 120000) throw new Error('Use up to 120,000 characters');
                  setContent(text);
                  setFileError('');
                } catch (e) {
                  setFileError(errorMessage(e));
                }
              }
            }}
          />
          <label className="field full-width">
            <span>Campus document text</span>
            <textarea
              rows={7}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              maxLength={120000}
            />
          </label>
          {fileError && (
            <p role="alert" className="notice error">
              {fileError}
            </p>
          )}
        </TaskForm>
        <Table
          headers={['Document', 'Type', 'Passages', 'Index status', 'PDF']}
          rows={(data.data?.documents ?? []).map((d) => [
            d.title,
            d.sourceModule,
            d.chunks,
            d.pendingId ? (
              <Action run={() => apiClient.post('/ai/documents/' + d.pendingId + '/reindex')}>
                Reindex preserved text
              </Action>
            ) : (
              'Indexed'
            ),
            d.documentId ? (
              <Action run={() => apiClient.delete('/ai/documents/' + d.documentId)}>Delete PDF</Action>
            ) : (
              'Text only'
            ),
          ])}
          empty="Index a campus document to make it available to the assistant."
        />
      </Panel>
    </>
  );
}
