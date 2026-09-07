import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import { AiChatWidget } from '../components/AiChatWidget';
import { 
  BookOpen, 
  Calendar, 
  CreditCard, 
  Bot, 
  Home, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  RefreshCw,
  Search,
  Award,
  TrendingUp,
  Layers,
  ChevronRight,
  User,
  ShieldCheck,
  Building,
  Sparkles,
  UserCheck,
  Upload,
  PlusCircle,
  FileSpreadsheet
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'academic' | 'attendance' | 'fees' | 'hostel' | 'analytics' | 'approvals' | 'management'>('overview');
  
  // Data states
  const [courses, setCourses] = useState<any[]>([]);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [attendanceData, setAttendanceData] = useState<any>(null);
  const [feesData, setFeesData] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [dropoutRisk, setDropoutRisk] = useState<any>(null);
  const [pendingUsers, setPendingUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null);

  // User & Student Management States
  const [newFullName, setNewFullName] = useState<string>('');
  const [newUserEmail, setNewUserEmail] = useState<string>('');
  const [newUserRole, setNewUserRole] = useState<'teacher' | 'student' | 'staff'>('teacher');
  const [newUserDept, setNewUserDept] = useState<string>(user?.department || '');
  const [newUserPass, setNewUserPass] = useState<string>('');
  const [createSuccessMsg, setCreateSuccessMsg] = useState<string | null>(null);

  // Bulk CSV States
  const [csvContent, setCsvContent] = useState<string>('fullName,email,department,studentId\n');
  const [importStatusMsg, setImportStatusMsg] = useState<string | null>(null);

  // Load Module Data
  useEffect(() => {
    const loadAllModuleData = async () => {
      setLoading(true);
      try {
        const promises: Promise<any>[] = [
          apiClient.get('/academic/courses'),
          apiClient.get('/academic/timetable'),
          apiClient.get('/attendance/me'),
          apiClient.get('/fees/me'),
          apiClient.get('/campus/hostel/rooms'),
          apiClient.get('/campus/library/books'),
          apiClient.get('/analytics/dropout-risk'),
        ];

        if (user?.role === 'admin' || user?.role === 'hod') {
          promises.push(apiClient.get('/auth/pending-users'));
        }

        const results = await Promise.allSettled(promises);

        if (results[0].status === 'fulfilled') setCourses(results[0].value.data.courses || []);
        if (results[1].status === 'fulfilled') setTimetable(results[1].value.data.timetable || []);
        if (results[2].status === 'fulfilled') setAttendanceData(results[2].value.data);
        if (results[3].status === 'fulfilled') setFeesData(results[3].value.data.fees || []);
        if (results[4].status === 'fulfilled') setRooms(results[4].value.data.rooms || []);
        if (results[5].status === 'fulfilled') setBooks(results[5].value.data.books || []);
        if (results[6].status === 'fulfilled') setDropoutRisk(results[6].value.data);
        if (results[7] && results[7].status === 'fulfilled') setPendingUsers(results[7].value.data.pendingUsers || []);
      } catch (err) {
        console.error('Error fetching module data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAllModuleData();
  }, [user]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateSuccessMsg(null);
    try {
      const targetDept = user?.role === 'hod' ? (user.department || newUserDept) : newUserDept;
      const res = await apiClient.post('/auth/create-user', {
        fullName: newFullName,
        email: newUserEmail,
        password: newUserPass,
        role: newUserRole,
        department: targetDept,
        employeeId: newUserRole !== 'student' ? `EMP-${Date.now().toString().slice(-4)}` : undefined,
        studentId: newUserRole === 'student' ? `STU-${Date.now().toString().slice(-4)}` : undefined,
      });

      setCreateSuccessMsg(`🎉 Successfully created ${newUserRole} "${res.data.user.fullName}" in department "${res.data.user.department || 'General'}"!`);
      setNewFullName('');
      setNewUserEmail('');
    } catch (err: any) {
      alert('Failed to create user: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleCsvBulkImport = async () => {
    setImportStatusMsg(null);
    try {
      // Parse CSV text
      const lines = csvContent.trim().split('\n');
      if (lines.length <= 1) {
        alert('Please provide CSV data with a header and at least one student row.');
        return;
      }

      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      const studentRecords: any[] = [];

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.trim());
        if (cols.length < 2 || !cols[0] || !cols[1]) continue;

        const record: any = {};
        headers.forEach((h, idx) => {
          if (h.includes('name')) record.fullName = cols[idx];
          else if (h.includes('email')) record.email = cols[idx];
          else if (h.includes('dept') || h.includes('department')) record.department = cols[idx];
          else if (h.includes('id') || h.includes('student')) record.studentId = cols[idx];
        });

        if (!record.fullName) record.fullName = cols[0];
        if (!record.email) record.email = cols[1];
        if (!record.department && user?.department) record.department = user.department;

        studentRecords.push(record);
      }

      if (studentRecords.length === 0) {
        alert('No valid student records found in CSV text.');
        return;
      }

      const res = await apiClient.post('/auth/import-students', { students: studentRecords });
      setImportStatusMsg(`🚀 Successfully imported ${res.data.importedCount} students! All records are auto-approved for login.`);
    } catch (err: any) {
      alert('Bulk import failed: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleApproval = async (userId: string, action: 'approve' | 'reject') => {
    try {
      await apiClient.post('/auth/approve-user', { userId, action });
      const pRes = await apiClient.get('/auth/pending-users');
      setPendingUsers(pRes.data.pendingUsers || []);
      alert(`User ${action === 'approve' ? 'approved' : 'rejected'} successfully!`);
    } catch (err: any) {
      alert(`Failed to ${action} user: ` + (err.response?.data?.error || err.message));
    }
  };

  const handlePayFee = async (feeId: string) => {
    setPaymentSuccess(null);
    try {
      const orderRes = await apiClient.post('/fees/razorpay/create-order', { feeId });
      const { razorpayOrderId } = orderRes.data.order;
      
      // Simulate Razorpay Gateway Verification
      const verifyRes = await apiClient.post('/fees/razorpay/verify', {
        feeId,
        razorpayOrderId,
        razorpayPaymentId: `pay_${Date.now()}`,
      });

      setPaymentSuccess(`Fee Payment Successful! Receipt ID: ${verifyRes.data.receiptNumber}`);
      
      // Refresh fee data
      const fRes = await apiClient.get('/fees/me');
      setFeesData(fRes.data.fees);
    } catch (err: any) {
      alert('Payment processing failed: ' + err.message);
    }
  };

  return (
    <div style={{ width: '100%', maxWidth: '100%', margin: 0, padding: '24px 32px', boxSizing: 'border-box' }}>
      {/* Toast Banner */}
      {paymentSuccess && (
        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '14px 20px', borderRadius: '12px', color: '#047857', fontSize: '14px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>🎉 {paymentSuccess}</span>
          <button onClick={() => setPaymentSuccess(null)} style={{ background: 'none', border: 'none', color: '#047857', cursor: 'pointer', fontWeight: '700' }}>✕</button>
        </div>
      )}

      {/* Hero Welcome Banner */}
      <div
        className="glass-panel animate-fade-in"
        style={{
          padding: '36px',
          marginBottom: '32px',
          background: 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)',
          position: 'relative',
          overflow: 'hidden',
          borderColor: 'var(--border)',
          boxShadow: '0 4px 12px -2px rgba(0, 0, 0, 0.05)',
        }}
      >
        <div style={{ position: 'relative', zIndex: 2 }}>
          <h1 style={{ fontSize: '32px', fontWeight: '800', margin: '0 0 6px 0' }} className="gradient-text">
            Welcome back, {user?.fullName}! 👋
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px', maxWidth: '650px', margin: 0 }}>
            Institutional OS & embedded AI Assistant. Monitor real-time timetables, attendance trends, fee invoices, and early intervention signals.
          </p>
        </div>
      </div>

      {/* Pill Navigation Bar */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '28px', overflowX: 'auto', paddingBottom: '6px' }}>
        {[
          { id: 'overview', label: 'Dashboard Overview', icon: Layers },
          { id: 'academic', label: 'Academics & Timetable', icon: BookOpen },
          { id: 'attendance', label: 'Attendance & RFID', icon: Calendar },
          { id: 'fees', label: 'Fees & Payments', icon: CreditCard },
          { id: 'hostel', label: 'Hostel & Library', icon: Home },
          { id: 'analytics', label: 'Dropout Risk Signals', icon: AlertTriangle },
          ...(user?.role === 'admin' || user?.role === 'hod' ? [{ id: 'management', label: 'User & Student Management', icon: UserCheck }] : []),
          ...(user?.role === 'admin' || user?.role === 'hod' ? [{ id: 'approvals', label: `User Approvals (${pendingUsers.length})`, icon: ShieldCheck }] : []),
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={isActive ? 'btn-primary' : 'btn-secondary'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13px',
                padding: '10px 18px',
                borderRadius: '12px',
                whiteSpace: 'nowrap',
              }}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content 1: Overview */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          {/* Key Metrics Row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
            <div className="glass-panel glass-panel-hover" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(37, 99, 235, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BookOpen size={22} color="var(--primary)" />
                </div>
                <span style={{ fontSize: '11px', color: 'var(--accent-cyan)', background: 'rgba(2, 132, 199, 0.1)', padding: '2px 8px', borderRadius: '10px', border: '1px solid rgba(2, 132, 199, 0.2)', fontWeight: '600' }}>Active</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>Enrolled Courses</p>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-main)', margin: '4px 0 8px 0' }}>{courses.length}</h2>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Registered in Department Catalog</p>
            </div>

            <div className="glass-panel glass-panel-hover" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(5, 150, 105, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Calendar size={22} color="var(--accent-emerald)" />
                </div>
                <span style={{ fontSize: '11px', color: 'var(--accent-emerald)', background: 'rgba(5, 150, 105, 0.1)', padding: '2px 8px', borderRadius: '10px', border: '1px solid rgba(5, 150, 105, 0.2)', fontWeight: '600' }}>Passed</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>Attendance Aggregate</p>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--accent-emerald)', margin: '4px 0 8px 0' }}>
                {attendanceData?.summary?.percentage ?? '—'}
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Eligible for Semester Exams (≥ 75%)</p>
            </div>

            <div className="glass-panel glass-panel-hover" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(220, 38, 38, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CreditCard size={22} color="var(--accent-rose)" />
                </div>
                <span style={{ fontSize: '11px', color: 'var(--accent-rose)', background: 'rgba(220, 38, 38, 0.1)', padding: '2px 8px', borderRadius: '10px', border: '1px solid rgba(220, 38, 38, 0.2)', fontWeight: '600' }}>Due</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>Pending Semester Fee</p>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--accent-rose)', margin: '4px 0 8px 0' }}>
                ₹ {feesData.find((f) => f.status === 'pending')?.amount || '0.00'}
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Razorpay Online Gateway Ready</p>
            </div>
          </div>

          {/* Quick Schedule Preview */}
          <div className="glass-panel" style={{ padding: '28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '18px', color: 'var(--text-main)', margin: 0 }}>Today's Class Schedule</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>Your personalized weekly lecture timetable</p>
              </div>
              <button onClick={() => setActiveTab('academic')} className="btn-secondary" style={{ fontSize: '12px' }}>
                View Full Timetable →
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              {timetable.length === 0 ? (
                <div style={{ gridColumn: '1/-1', padding: '32px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', border: '1px dashed var(--border)', color: 'var(--text-secondary)', fontSize: '14px' }}>
                  No timetable entries yet. Classes will appear here once scheduled.
                </div>
              ) : timetable.slice(0, 3).map((item, idx) => (
                <div key={idx} style={{ background: '#f8fafc', border: '1px solid var(--border)', padding: '16px', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: '700' }}>{item.dayOfWeek} • {item.startTime}</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-secondary)', background: '#e2e8f0', padding: '2px 8px', borderRadius: '8px', fontWeight: '600' }}>{item.roomNumber}</span>
                  </div>
                  <h4 style={{ fontSize: '15px', color: 'var(--text-main)', margin: 0, fontWeight: '700' }}>{item.courseTitle}</h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>Code: {item.courseCode} | {item.facultyName}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 2: Academic & Timetable */}
      {activeTab === 'academic' && (
        <div className="glass-panel animate-fade-in" style={{ padding: '28px' }}>
          <h3 style={{ fontSize: '20px', color: 'var(--text-main)', marginBottom: '6px' }}>Academic Courses & Weekly Timetable</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Real institutional schedule and department course catalog</p>

          {timetable.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', background: '#f8fafc', borderRadius: '14px', border: '1px dashed var(--border)' }}>
              <BookOpen size={36} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
              <h4 style={{ color: 'var(--text-main)', fontSize: '15px', margin: '0 0 6px 0' }}>No Timetable Entries</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: 0 }}>Scheduled classes will appear here once added to the system.</p>
            </div>
          ) : (
          <table className="modern-table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Time Window</th>
                <th>Course Details</th>
                <th>Room / Wing</th>
                <th>Faculty</th>
              </tr>
            </thead>
            <tbody>
              {timetable.map((row, idx) => (
                <tr key={idx}>
                  <td style={{ fontWeight: '700', color: 'var(--primary)' }}>{row.dayOfWeek}</td>
                  <td style={{ color: 'var(--text-main)', fontWeight: '500' }}>{row.startTime} - {row.endTime}</td>
                  <td>
                    <div style={{ color: 'var(--text-main)', fontWeight: '600' }}>{row.courseTitle}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Code: {row.courseCode}</div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{row.roomNumber}</td>
                  <td style={{ color: 'var(--text-main)' }}>{row.facultyName}</td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>
      )}

      {/* Tab Content 3: Attendance */}
      {activeTab === 'attendance' && (
        <div className="glass-panel animate-fade-in" style={{ padding: '28px' }}>
          <h3 style={{ fontSize: '20px', color: 'var(--text-main)', marginBottom: '6px' }}>Attendance Log & RFID Scanner Registry</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Automated RFID gate scans and manual entry tracking</p>

          <div style={{ background: '#f8fafc', border: '1px solid var(--border)', padding: '20px', borderRadius: '14px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: '600' }}>Aggregate Attendance Percentage</span>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--accent-emerald)', margin: '4px 0 0 0' }}>
                {attendanceData?.summary?.percentage ?? '—'}
              </h2>
            </div>
            <span className="badge badge-student" style={{ padding: '6px 16px', fontSize: '12px' }}>
              Status: Exam Eligible (≥ 75%)
            </span>
          </div>

          {(!attendanceData?.records || attendanceData.records.length === 0) ? (
            <div style={{ padding: '48px', textAlign: 'center', background: '#f8fafc', borderRadius: '14px', border: '1px dashed var(--border)' }}>
              <Calendar size={36} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
              <h4 style={{ color: 'var(--text-main)', fontSize: '15px', margin: '0 0 6px 0' }}>No Attendance Records</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: 0 }}>RFID scans and manual attendance entries will appear here.</p>
            </div>
          ) : (
          <table className="modern-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Course</th>
                <th>Status</th>
                <th>Verification Mode</th>
              </tr>
            </thead>
            <tbody>
              {(attendanceData?.records || []).map((r: any, idx: number) => (
                <tr key={idx}>
                  <td style={{ color: 'var(--text-main)', fontWeight: '600' }}>{r.date}</td>
                  <td style={{ color: 'var(--accent-cyan)', fontWeight: '600' }}>{r.courseCode || '—'}</td>
                  <td>
                    <span className={`badge badge-${r.status === 'present' ? 'student' : 'admin'}`}>
                      {r.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>RFID Gate Scanner / Manual</td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>
      )}

      {/* Tab Content 4: Fees & Payments */}
      {activeTab === 'fees' && (
        <div className="glass-panel animate-fade-in" style={{ padding: '28px' }}>
          <h3 style={{ fontSize: '20px', color: 'var(--text-main)', marginBottom: '6px' }}>Fee Invoices & Razorpay Online Payment</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Digital invoices, instant Razorpay checkout, and receipt generation</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {feesData.length === 0 ? (
              <div style={{ padding: '48px', textAlign: 'center', background: '#f8fafc', borderRadius: '14px', border: '1px dashed var(--border)' }}>
                <CreditCard size={36} color="var(--text-muted)" style={{ marginBottom: '12px' }} />
                <h4 style={{ color: 'var(--text-main)', fontSize: '15px', margin: '0 0 6px 0' }}>No Fee Invoices</h4>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: 0 }}>Your semester fee invoices will appear here once generated.</p>
              </div>
            ) : feesData.map((fee) => (
              <div key={fee.id} style={{ background: '#f8fafc', border: '1px solid var(--border)', padding: '20px', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h4 style={{ color: 'var(--text-main)', fontSize: '17px', fontWeight: '700', margin: 0 }}>{fee.title}</h4>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                    Due Date: {fee.dueDate} | Amount: <strong style={{ color: 'var(--text-main)', fontSize: '15px' }}>₹ {fee.amount}</strong>
                  </p>
                </div>
                <div>
                  {fee.status === 'paid' ? (
                    <span className="badge badge-student" style={{ padding: '8px 16px', fontSize: '13px' }}>Paid ✓</span>
                  ) : (
                    <button onClick={() => handlePayFee(fee.id)} className="btn-primary" style={{ padding: '10px 20px' }}>
                      Pay via Razorpay →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab Content 5: Hostel & Library */}
      {activeTab === 'hostel' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }} className="animate-fade-in">
          <div className="glass-panel" style={{ padding: '28px' }}>
            <h3 style={{ fontSize: '18px', color: 'var(--text-main)', marginBottom: '16px' }}>Hostel Room Allocations</h3>
            {rooms.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', border: '1px dashed var(--border)', color: 'var(--text-secondary)', fontSize: '14px' }}>
                <Home size={32} color="var(--text-muted)" style={{ marginBottom: '10px' }} />
                <p style={{ margin: 0 }}>No hostel rooms found. Room allocations will appear here.</p>
              </div>
            ) : rooms.map((room) => (
              <div key={room.id} style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', marginBottom: '12px', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '15px' }}>Room {room.roomNumber}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>{room.block}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Capacity: {room.occupiedCount} / {room.capacity} Occupied
                </div>
              </div>
            ))}
          </div>

          <div className="glass-panel" style={{ padding: '28px' }}>
            <h3 style={{ fontSize: '18px', color: 'var(--text-main)', marginBottom: '16px' }}>Library Book Catalog</h3>
            {books.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', background: '#f8fafc', borderRadius: '12px', border: '1px dashed var(--border)', color: 'var(--text-secondary)', fontSize: '14px' }}>
                <BookOpen size={32} color="var(--text-muted)" style={{ marginBottom: '10px' }} />
                <p style={{ margin: 0 }}>No books in catalog yet. Library entries will appear here.</p>
              </div>
            ) : books.map((book) => (
              <div key={book.id} style={{ background: '#f8fafc', padding: '14px', borderRadius: '10px', marginBottom: '12px', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: '700', color: 'var(--text-main)', fontSize: '15px' }}>{book.title}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>Author: {book.author}</div>
                <div style={{ fontSize: '12px', marginTop: '6px', color: book.availableCopies > 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)', fontWeight: '600' }}>
                  {book.availableCopies > 0 ? `✓ ${book.availableCopies} Copies Available` : '✖ All Copies Borrowed'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab Content 6: Dropout Risk Signals */}
      {activeTab === 'analytics' && (
        <div className="glass-panel animate-fade-in" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(220, 38, 38, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={24} color="var(--accent-rose)" />
            </div>
            <div>
              <h3 style={{ fontSize: '20px', color: 'var(--text-main)', margin: 0 }}>Early Intervention & Dropout Risk Signals</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>Rule-based detection on attendance shortage & academic retention</p>
            </div>
          </div>

          {dropoutRisk && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {dropoutRisk.flaggedStudents.map((s: any) => (
                <div key={s.id} style={{ background: '#fff1f2', border: '1px solid #fecdd3', padding: '20px', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ color: 'var(--text-main)', fontSize: '16px', fontWeight: '700', margin: 0 }}>{s.name} ({s.studentId})</h4>
                    <span className="badge badge-admin">{s.riskLevel}</span>
                  </div>
                  <p style={{ fontSize: '13px', color: '#e11d48', margin: '8px 0 0 0', fontWeight: '500' }}>
                    Factor: <strong>{s.primaryFactor}</strong> | Attendance: <strong>{s.attendanceRate}</strong>
                  </p>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '6px 0 0 0' }}>
                    💡 Recommended Intervention: {s.recommendedAction}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Content: User & Student Management (Admin & HOD) */}
      {activeTab === 'management' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }} className="animate-fade-in">
          {/* Top Banner Notice */}
          <div className="glass-panel" style={{ padding: '24px', background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)', border: '1px solid #bfdbfe' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <UserCheck size={28} color="var(--primary)" />
              <div>
                <h3 style={{ fontSize: '18px', color: 'var(--text-main)', margin: 0 }}>
                  {user?.role === 'hod' ? `HOD Management Hub - ${user.department} Department` : 'Admin User & Student Onboarding System'}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                  {user?.role === 'hod'
                    ? `As HOD of ${user.department}, teachers created here default automatically to your department and are auto-approved.`
                    : 'Create single teachers/staff accounts or bulk-import student cohorts via CSV/Excel formats.'}
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '24px' }}>
            {/* Form 1: Add Single Teacher / Staff */}
            <div className="glass-panel" style={{ padding: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                <PlusCircle size={20} color="var(--accent-emerald)" />
                <h3 style={{ fontSize: '18px', color: 'var(--text-main)', margin: 0 }}>Create Teacher / Staff Account</h3>
              </div>

              {createSuccessMsg && (
                <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', padding: '10px 14px', borderRadius: '10px', color: '#047857', fontSize: '13px', marginBottom: '16px', fontWeight: '500' }}>
                  {createSuccessMsg}
                </div>
              )}

              <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Enter full name"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Campus Email
                  </label>
                  <input
                    type="email"
                    className="input-field"
                    placeholder="name@institution.edu"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                      Assign Role
                    </label>
                    <select
                      className="input-field"
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as any)}
                    >
                      <option value="teacher">Teacher / Faculty</option>
                      <option value="staff">Department Staff</option>
                      <option value="student">Student</option>
                    </select>
                  </div>

                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                      Department
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      value={user?.role === 'hod' ? (user.department || 'Computer Science') : newUserDept}
                      onChange={(e) => setNewUserDept(e.target.value)}
                      disabled={user?.role === 'hod'}
                      style={{ background: user?.role === 'hod' ? '#f1f5f9' : undefined }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>
                    Temporary Password
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    value={newUserPass}
                    onChange={(e) => setNewUserPass(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn-primary" style={{ marginTop: '8px', padding: '12px', display: 'flex', justifyContent: 'center', gap: '8px' }}>
                  <span>✓ Create & Approve Account</span>
                </button>
              </form>
            </div>

            {/* Form 2: Bulk Import Students via CSV */}
            <div className="glass-panel" style={{ padding: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                <FileSpreadsheet size={20} color="var(--accent-cyan)" />
                <h3 style={{ fontSize: '18px', color: 'var(--text-main)', margin: 0 }}>Bulk Import Students via CSV / Excel</h3>
              </div>

              {importStatusMsg && (
                <div style={{ background: '#ecfeff', border: '1px solid #a5f3fc', padding: '10px 14px', borderRadius: '10px', color: '#0891b2', fontSize: '13px', marginBottom: '16px', fontWeight: '500' }}>
                  {importStatusMsg}
                </div>
              )}

              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                Paste CSV/Excel rows below or edit the template data. Headers: <code>fullName, email, department, studentId</code>
              </p>

              <textarea
                className="input-field"
                rows={7}
                style={{ fontFamily: 'monospace', fontSize: '12px', lineHeight: '1.4', whiteSpace: 'pre' }}
                value={csvContent}
                onChange={(e) => setCsvContent(e.target.value)}
              />

              <button
                type="button"
                onClick={handleCsvBulkImport}
                className="btn-primary"
                style={{ marginTop: '16px', padding: '12px', width: '100%', display: 'flex', justifyContent: 'center', gap: '8px', background: 'var(--accent-cyan)' }}
              >
                <Upload size={16} />
                <span>🚀 Parse & Import Student Batch</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content 7: Admin User Approvals */}
      {activeTab === 'approvals' && (
        <div className="glass-panel animate-fade-in" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(37, 99, 235, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ShieldCheck size={24} color="var(--primary)" />
              </div>
              <div>
                <h3 style={{ fontSize: '20px', color: 'var(--text-main)', margin: 0 }}>Pending User Registration Approvals</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>Approve or reject new faculty and student access requests</p>
              </div>
            </div>
            <span className="badge badge-admin" style={{ padding: '6px 14px', fontSize: '12px' }}>
              {pendingUsers.length} Pending Approval{pendingUsers.length === 1 ? '' : 's'}
            </span>
          </div>

          {pendingUsers.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', background: '#f8fafc', borderRadius: '14px', border: '1px dashed var(--border)' }}>
              <CheckCircle2 size={40} color="var(--accent-emerald)" style={{ marginBottom: '12px' }} />
              <h4 style={{ color: 'var(--text-main)', fontSize: '16px', margin: '0 0 6px 0' }}>All User Registrations Processed!</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', margin: 0 }}>There are currently no pending student or faculty accounts awaiting approval.</p>
            </div>
          ) : (
            <table className="modern-table">
              <thead>
                <tr>
                  <th>Applicant Name</th>
                  <th>Email Address</th>
                  <th>Requested Role</th>
                  <th>Department</th>
                  <th>ID Number</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingUsers.map((u) => (
                  <tr key={u.id}>
                    <td style={{ fontWeight: '700', color: 'var(--text-main)' }}>{u.fullName}</td>
                    <td style={{ color: 'var(--accent-cyan)' }}>{u.email}</td>
                    <td>
                      <span className={`badge badge-${u.role}`}>{u.role}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{u.department || 'N/A'}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{u.studentId || u.employeeId || 'N/A'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleApproval(u.id, 'approve')}
                          className="btn-primary"
                          style={{ padding: '6px 14px', fontSize: '12px', background: 'var(--accent-emerald)' }}
                        >
                          ✓ Approve
                        </button>
                        <button
                          onClick={() => handleApproval(u.id, 'reject')}
                          className="btn-secondary"
                          style={{ padding: '6px 14px', fontSize: '12px', borderColor: '#fecdd3', color: '#e11d48' }}
                        >
                          ✕ Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Floating RAG AI Chatbot Widget */}
      <AiChatWidget />
    </div>
  );
};
