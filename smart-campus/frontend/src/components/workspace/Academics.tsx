import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../api/client';
import {
  Field,
  Select,
  Panel,
  Status,
  Table,
  TaskForm,
  useData,
  personOptions,
  val,
  words,
  days,
  type Person,
} from './Controls';
export interface Section {
  id: string;
  courseCode: string;
  courseTitle: string;
  semester: string;
  academicYear: number;
  facultyName: string;
}
export interface Slot {
  id: string;
  sectionId: string;
  courseCode: string;
  courseTitle: string;
  facultyName: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomNumber: string;
  semester: string;
  startsOn: string;
  endsOn: string;
}
interface Course {
  id: string;
  code: string;
  title: string;
  department: string;
  credits: number;
}
interface Result {
  courseCode: string;
  courseTitle: string;
  semester: string | null;
  examName: string;
  score: string;
  grade: string;
  remarks: string | null;
}
export function Academics() {
  const { user } = useAuth();
  const role = user!.role,
    admin = role === 'admin',
    teach = ['admin', 'teacher', 'faculty'].includes(role);
  const courses = useData<{ courses: Course[] }>('/academic/courses'),
    sections = useData<{ sections: Section[] }>('/academic/sections'),
    slots = useData<{ timetable: Slot[] }>('/academic/timetable');
  const people = useData<{ people: Person[] }>(admin ? '/auth/directory' : undefined);
  const marks = useData<{ results: Result[] }>(role === 'student' ? '/academic/results/me' : undefined);
  const [selected, setSelected] = useState('');
  const roster = useData<{ students: Person[] }>(
    selected ? '/academic/sections/' + selected + '/roster' : undefined,
  );
  const sectionOptions = (sections.data?.sections ?? []).map((s) => ({
    value: s.id,
    label: [s.courseCode, s.semester, s.academicYear, s.facultyName].join(' · '),
  }));
  const studentOptions = personOptions(people.data?.people.filter((p) => p.role === 'student'));
  return (
    <>
      <Status loads={[courses, sections, slots, people, marks, roster]} />
      <Panel title="Timetable">
        <Table
          headers={['Day', 'Time', 'Course', 'Instructor', 'Room', 'Term']}
          rows={[...(slots.data?.timetable ?? [])]
            .sort(
              (a, b) =>
                days.indexOf(a.dayOfWeek) - days.indexOf(b.dayOfWeek) ||
                a.startTime.localeCompare(b.startTime),
            )
            .map((s) => [
              s.dayOfWeek,
              s.startTime + '–' + s.endTime,
              s.courseCode + ' · ' + s.courseTitle,
              s.facultyName,
              s.roomNumber,
              s.semester,
            ])}
          empty="No classes are scheduled for your sections."
        />
      </Panel>
      {role === 'student' && (
        <Panel title="My transcript">
          <Table
            headers={['Course', 'Term', 'Examination', 'Score / 100', 'Grade', 'Remarks']}
            rows={(marks.data?.results ?? []).map((m) => [
              m.courseCode + ' · ' + m.courseTitle,
              m.semester,
              m.examName,
              m.score,
              m.grade,
              m.remarks,
            ])}
            empty="Your published results will appear here."
          />
        </Panel>
      )}
      <Panel title="Course catalogue">
        <Table
          headers={['Code', 'Course', 'Department', 'Credits']}
          rows={(courses.data?.courses ?? []).map((c) => [c.code, c.title, c.department, c.credits])}
        />
        {(admin || role === 'faculty') && (
          <TaskForm
            title="Create course"
            submit="Create course"
            run={(f) =>
              apiClient.post('/academic/courses', {
                code: val(f, 'code'),
                title: val(f, 'title'),
                department: val(f, 'department'),
                credits: Number(val(f, 'credits')),
              })
            }
          >
            <Field label="Course code" name="code" required />
            <Field label="Course title" name="title" required />
            <Field label="Department" name="department" required defaultValue={user?.department ?? ''} />
            <Field label="Credits" name="credits" type="number" min={1} max={10} defaultValue={3} required />
          </TaskForm>
        )}
      </Panel>
      {admin && (
        <Panel title="Sections and enrolment">
          <TaskForm
            title="Assign instructor"
            submit="Create section"
            run={(f) =>
              apiClient.post('/academic/sections', {
                courseId: val(f, 'course'),
                facultyId: val(f, 'instructor'),
                semester: val(f, 'semester'),
                academicYear: Number(val(f, 'year')),
                startsOn: val(f, 'startsOn') || undefined,
                endsOn: val(f, 'endsOn') || undefined,
              })
            }
          >
            <Select
              label="Course"
              name="course"
              required
              options={(courses.data?.courses ?? []).map((c) => ({
                value: c.id,
                label: c.code + ' · ' + c.title,
              }))}
            />
            <Select
              label="Instructor"
              name="instructor"
              required
              options={personOptions(
                people.data?.people.filter((p) => ['teacher', 'faculty'].includes(p.role)),
              )}
            />
            <Field label="Term" name="semester" required maxLength={20} />
            <Field
              label="Academic year"
              name="year"
              type="number"
              defaultValue={new Date().getFullYear()}
              min={2000}
              max={2200}
              required
            />
            <Field label="Term start (optional)" name="startsOn" type="date" />
            <Field label="Term end (optional)" name="endsOn" type="date" />
          </TaskForm>
          <TaskForm
            title="Schedule a class"
            submit="Save class time"
            run={(f) =>
              apiClient.post('/academic/timetable', {
                sectionId: val(f, 'section'),
                dayOfWeek: val(f, 'day'),
                startTime: val(f, 'start'),
                endTime: val(f, 'end'),
                roomNumber: val(f, 'room'),
              })
            }
          >
            <Select label="Section" name="section" options={sectionOptions} required />
            <Select label="Weekday" name="day" options={words(days)} required />
            <Field label="Start time" name="start" type="time" required />
            <Field label="End time" name="end" type="time" required />
            <Field label="Room" name="room" required />
          </TaskForm>
          <TaskForm
            title="Enrol a student"
            submit="Enrol student"
            run={(f) =>
              apiClient.post('/academic/enrollments', {
                sectionId: val(f, 'section'),
                studentId: val(f, 'student'),
              })
            }
          >
            <Select label="Section" name="section" options={sectionOptions} required />
            <Select label="Student" name="student" options={studentOptions} required />
          </TaskForm>
        </Panel>
      )}
      {teach && (
        <Panel title="Publish marks">
          <Select
            label="Teaching section"
            value={selected}
            options={sectionOptions}
            onChange={(e) => setSelected(e.target.value)}
          />
          {selected && (
            <TaskForm
              key={selected}
              submit="Publish result"
              run={(f) =>
                apiClient.post('/academic/results', {
                  sectionId: selected,
                  studentId: val(f, 'student'),
                  examName: val(f, 'exam'),
                  score: Number(val(f, 'score')),
                  remarks: val(f, 'remarks') || undefined,
                })
              }
            >
              <Select
                label="Enrolled student"
                name="student"
                required
                options={personOptions(roster.data?.students)}
              />
              <Field label="Examination" name="exam" required />
              <Field
                label="Score out of 100"
                type="number"
                step=".01"
                min={0}
                max={100}
                name="score"
                required
              />
              <Field label="Remarks (optional)" name="remarks" />
            </TaskForm>
          )}
        </Panel>
      )}
    </>
  );
}
