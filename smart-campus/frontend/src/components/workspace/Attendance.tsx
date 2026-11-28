import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { apiClient } from '../../api/client';
import { Field, Select, Panel, Table, Status, TaskForm, useData, val, words, type Person } from './Controls';
import type { Slot } from './Academics';
type Mark = 'present' | 'absent' | 'late' | 'excused';
interface Summary {
  courseCode?: string;
  total: number;
  presentCount: number;
  percentage: string | null;
  lowAttendance: boolean;
}
interface AttendanceReport {
  perCourse: Summary[];
  records: { date: string; courseCode: string; status: Mark }[];
}
function StudentAttendance() {
  const data = useData<AttendanceReport>('/attendance/me');
  return (
    <>
      <Status loads={[data]} />
      <Panel title="Attendance by course">
        <Table
          headers={['Course', 'Counted present', 'Counted sessions', 'Attendance', 'Standing']}
          rows={(data.data?.perCourse ?? []).map((r) => [
            r.courseCode,
            r.presentCount,
            r.total,
            r.percentage,
            r.total ? (r.lowAttendance ? 'Below 75%' : 'Meets threshold') : 'No counted sessions',
          ])}
        />
      </Panel>
      <Panel title="Attendance log">
        <Table
          headers={['Date', 'Course', 'Status']}
          rows={(data.data?.records ?? []).map((r) => [r.date, r.courseCode, r.status])}
        />
      </Panel>
    </>
  );
}
function RollCall({ slot, date }: { slot: Slot; date: string }) {
  const roster = useData<{ students: Person[] }>('/attendance/sections/' + slot.sectionId + '/roster');
  const records = useData<{ records: { studentId: string; status: Mark }[] }>(
    '/attendance/session?' + new URLSearchParams({ sectionId: slot.sectionId, timetableId: slot.id, date }),
  );
  const [edits, setEdits] = useState<Record<string, string>>({});
  const existing = Object.fromEntries((records.data?.records ?? []).map((r) => [r.studentId, r.status]));
  return (
    <>
      <Status loads={[roster, records]} />
      {roster.data &&
        records.data &&
        (roster.data.students.length ? (
          <TaskForm
            reset={false}
            submit="Save roll-call"
            run={async (f) => {
              await apiClient.post('/attendance/record', {
                sectionId: slot.sectionId,
                timetableId: slot.id,
                date,
                records: roster.data!.students.map((s) => ({ studentId: s.id, status: val(f, s.id) })),
              });
              setEdits({});
              return 'Roll-call saved for ' + date + '.';
            }}
          >
            <div className="full-width">
              <button
                type="button"
                onClick={() =>
                  setEdits(
                    Object.fromEntries(
                      roster.data!.students.map((s) => [s.id, edits[s.id] || existing[s.id] || 'present']),
                    ),
                  )
                }
              >
                Mark remaining students present
              </button>
              <div className="roster">
                {roster.data.students.map((s) => (
                  <Select
                    key={s.id}
                    label={s.fullName + (s.studentId ? ' · ' + s.studentId : '')}
                    name={s.id}
                    required
                    options={words(['present', 'absent', 'late', 'excused'])}
                    value={edits[s.id] ?? existing[s.id] ?? ''}
                    onChange={(e) => setEdits({ ...edits, [s.id]: e.target.value })}
                  />
                ))}
              </div>
            </div>
          </TaskForm>
        ) : (
          <p className="empty">No students are enrolled in this section.</p>
        ))}
    </>
  );
}
function FacultyAttendance() {
  const { siteConfig } = useSiteConfig();
  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: siteConfig.academicPolicy.timeZone }).format(new Date()),
  );
  const [slotId, setSlotId] = useState('');
  const slots = useData<{ timetable: Slot[] }>('/attendance/timetable');
  const day = date
    ? new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
    : '';
  const options = (slots.data?.timetable ?? []).filter(
    (s) => s.dayOfWeek === day && date >= s.startsOn && date <= s.endsOn,
  );
  const slot = options.find((s) => s.id === slotId);
  return (
    <Panel title="Section roll-call">
      <Status loads={[slots]} />
      <div className="field-grid">
        <Field
          label="Class date"
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setSlotId('');
          }}
        />
        <Select
          label="Scheduled class"
          value={slotId}
          options={options.map((s) => ({
            value: s.id,
            label: s.courseCode + ' · ' + s.startTime + '–' + s.endTime + ' · ' + s.roomNumber,
          }))}
          onChange={(e) => setSlotId(e.target.value)}
        />
      </div>
      {!options.length && !slots.loading && <p className="empty">No class is scheduled on this weekday.</p>}
      {slot && <RollCall key={date + slot.id} slot={slot} date={date} />}
    </Panel>
  );
}
export function Attendance() {
  return useAuth().user?.role === 'student' ? <StudentAttendance /> : <FacultyAttendance />;
}
