import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../api/client';
import {
  Field,
  Select,
  Panel,
  Table,
  Status,
  TaskForm,
  Action,
  useData,
  personOptions,
  val,
  type Person,
} from './Controls';
interface Room {
  id: string;
  block: string;
  roomNumber: string;
  capacity: number;
  occupiedCount: number;
}
interface Allocation {
  student: string;
  block: string;
  roomNumber: string;
  allocatedAt: string;
}
export function Hostel() {
  const admin = useAuth().user!.role === 'admin';
  const rooms = useData<{ rooms: Room[] }>('/campus/hostel/rooms'),
    allocations = useData<{ allocations: Allocation[] }>('/campus/hostel/allocations');
  const people = useData<{ people: Person[] }>(admin ? '/auth/directory' : undefined);
  const list = rooms.data?.rooms ?? [];
  return (
    <>
      <Status loads={[rooms, allocations, people]} />
      <Panel title={admin ? 'Room allocations' : 'My room'}>
        <Table
          headers={['Resident', 'Block', 'Room', 'Allocated']}
          rows={(allocations.data?.allocations ?? []).map((a) => [
            a.student,
            a.block,
            a.roomNumber,
            a.allocatedAt.slice(0, 10),
          ])}
          empty="No room has been allocated."
        />
        {admin && (
          <TaskForm
            title="Allocate a room"
            submit="Allocate room"
            run={(f) =>
              apiClient.post('/campus/hostel/allocate', {
                studentId: val(f, 'student'),
                roomId: val(f, 'room'),
              })
            }
          >
            <Select
              label="Student"
              name="student"
              required
              options={personOptions(people.data?.people.filter((p) => p.role === 'student'))}
            />
            <Select
              label="Available room"
              name="room"
              required
              options={list
                .filter((r) => r.occupiedCount < r.capacity)
                .map((r) => ({ value: r.id, label: r.block + ' · ' + r.roomNumber }))}
            />
          </TaskForm>
        )}
      </Panel>
      <Panel title="Room inventory">
        <Table
          headers={['Block', 'Room', 'Occupied', 'Capacity']}
          rows={list.map((r) => [r.block, r.roomNumber, r.occupiedCount, r.capacity])}
        />
        {admin && (
          <TaskForm
            title="Add room"
            submit="Add room"
            run={(f) =>
              apiClient.post('/campus/hostel/rooms', {
                block: val(f, 'block'),
                roomNumber: val(f, 'room'),
                capacity: Number(val(f, 'capacity')),
              })
            }
          >
            <Field label="Block" name="block" required />
            <Field label="Room number" name="room" required />
            <Field label="Bed capacity" name="capacity" type="number" min={1} required />
          </TaskForm>
        )}
      </Panel>
    </>
  );
}
interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  totalCopies: number;
  availableCopies: number;
}
interface Issue {
  id: string;
  bookTitle: string;
  borrower: string;
  issuedAt: string;
  dueDate: string;
  returnedAt: string | null;
}
export function Library() {
  const role = useAuth().user!.role,
    circulation = ['admin', 'staff', 'faculty'].includes(role);
  const [search, setSearch] = useState('');
  const books = useData<{ books: Book[] }>('/campus/library/books?q=' + encodeURIComponent(search));
  const issues = useData<{ issues: Issue[] }>(
    circulation ? '/campus/library/issues' : '/campus/library/my-issues',
  );
  const people = useData<{ people: Person[] }>(circulation ? '/auth/directory' : undefined);
  const list = books.data?.books ?? [];
  return (
    <>
      <Status loads={[books, issues, people]} />
      <Panel title="Library catalogue">
        <Field
          label="Search title, author or ISBN"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Table
          headers={['Title', 'Author', 'ISBN', 'Copies available']}
          rows={list.map((b) => [b.title, b.author, b.isbn, b.availableCopies + ' / ' + b.totalCopies])}
          empty={search ? 'No matching books.' : 'The catalogue is empty.'}
        />
        {role === 'admin' && (
          <TaskForm
            title="Catalogue a book"
            submit="Add book"
            run={(f) =>
              apiClient.post('/campus/library/books', {
                title: val(f, 'title'),
                author: val(f, 'author'),
                isbn: val(f, 'isbn') || undefined,
                totalCopies: Number(val(f, 'copies')),
              })
            }
          >
            <Field label="Title" name="title" required />
            <Field label="Author" name="author" required />
            <Field label="ISBN (optional)" name="isbn" />
            <Field label="Copies" name="copies" type="number" min={1} defaultValue={1} required />
          </TaskForm>
        )}
      </Panel>
      <Panel title={circulation ? 'Library circulation' : 'My borrowed books'}>
        {circulation && (
          <TaskForm
            title="Issue a book"
            submit="Issue book"
            run={(f) =>
              apiClient.post('/campus/library/issue', {
                bookId: val(f, 'book'),
                studentId: val(f, 'student'),
                dueDate: val(f, 'due'),
              })
            }
          >
            <Select
              label="Available title"
              name="book"
              required
              options={list
                .filter((b) => b.availableCopies > 0)
                .map((b) => ({ value: b.id, label: b.title + ' · ' + b.author }))}
            />
            <Select
              label="Borrower"
              name="student"
              required
              options={personOptions(people.data?.people.filter((p) => p.role === 'student'))}
            />
            <Field label="Return due" name="due" type="date" required />
          </TaskForm>
        )}
        <Table
          headers={['Book', 'Borrower', 'Issued', 'Due', 'Return']}
          rows={(issues.data?.issues ?? []).map((i) => [
            i.bookTitle,
            i.borrower,
            i.issuedAt.slice(0, 10),
            i.dueDate,
            i.returnedAt ? (
              i.returnedAt.slice(0, 10)
            ) : circulation ? (
              <Action run={() => apiClient.post('/campus/library/return', { issueId: i.id })}>
                Mark returned
              </Action>
            ) : (
              'On loan'
            ),
          ])}
        />
      </Panel>
    </>
  );
}
