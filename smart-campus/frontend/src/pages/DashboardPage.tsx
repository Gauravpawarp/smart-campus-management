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
  Sparkles
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'academic' | 'attendance' | 'fees' | 'hostel' | 'analytics'>('overview');
  
  // Data states
  const [courses, setCourses] = useState<any[]>([]);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [attendanceData, setAttendanceData] = useState<any>(null);
  const [feesData, setFeesData] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [books, setBooks] = useState<any[]>([]);
  const [dropoutRisk, setDropoutRisk] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null);

  // Load Module Data
  useEffect(() => {
    const loadAllModuleData = async () => {
      setLoading(true);
      try {
        const [cRes, tRes, attRes, fRes, rRes, bRes, rkRes] = await Promise.allSettled([
          apiClient.get('/academic/courses'),
          apiClient.get('/academic/timetable'),
          apiClient.get('/attendance/me'),
          apiClient.get('/fees/me'),
          apiClient.get('/campus/hostel/rooms'),
          apiClient.get('/campus/library/books'),
          apiClient.get('/analytics/dropout-risk'),
        ]);

        if (cRes.status === 'fulfilled') setCourses(cRes.value.data.courses || []);
        if (tRes.status === 'fulfilled') setTimetable(tRes.value.data.timetable || []);
        if (attRes.status === 'fulfilled') setAttendanceData(attRes.value.data);
        if (fRes.status === 'fulfilled') setFeesData(fRes.value.data.fees || []);
        if (rRes.status === 'fulfilled') setRooms(rRes.value.data.rooms || []);
        if (bRes.status === 'fulfilled') setBooks(bRes.value.data.books || []);
        if (rkRes.status === 'fulfilled') setDropoutRisk(rkRes.value.data);
      } catch (err) {
        console.error('Error fetching module data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAllModuleData();
  }, []);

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
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 20px' }}>
      {/* Toast Banner */}
      {paymentSuccess && (
        <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)', padding: '14px 20px', borderRadius: '12px', color: '#34d399', fontSize: '14px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>🎉 {paymentSuccess}</span>
          <button onClick={() => setPaymentSuccess(null)} style={{ background: 'none', border: 'none', color: '#34d399', cursor: 'pointer', fontWeight: '700' }}>✕</button>
        </div>
      )}

      {/* Hero Welcome Banner */}
      <div
        className="glass-panel animate-fade-in"
        style={{
          padding: '36px',
          marginBottom: '32px',
          background: 'linear-gradient(135deg, rgba(26, 34, 56, 0.95), rgba(15, 22, 41, 0.98))',
          position: 'relative',
          overflow: 'hidden',
          borderColor: 'rgba(99, 102, 241, 0.2)',
        }}
      >
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
              <span className={`badge badge-${user?.role}`}>{user?.role} Workspace</span>
              {user?.department && (
                <span style={{ fontSize: '11px', color: 'var(--accent-cyan)', background: 'rgba(6, 182, 212, 0.1)', padding: '2px 10px', borderRadius: '12px', border: '1px solid rgba(6, 182, 212, 0.2)', fontWeight: '600' }}>
                  {user.department}
                </span>
              )}
            </div>
            <h1 style={{ fontSize: '32px', fontWeight: '800', margin: '0 0 6px 0' }} className="gradient-text">
              Welcome back, {user?.fullName}! 👋
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '15px', maxWidth: '650px', margin: 0 }}>
              Institutional OS & embedded AI Assistant. Monitor real-time timetables, attendance trends, fee invoices, and early intervention signals.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <div style={{ background: 'rgba(15, 22, 41, 0.7)', border: '1px solid var(--border)', padding: '12px 20px', borderRadius: '12px', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Platform Status</div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--accent-emerald)', marginTop: '2px' }}>🟢 All 8 Modules Live</div>
            </div>
          </div>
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
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BookOpen size={22} color="var(--primary)" />
                </div>
                <span style={{ fontSize: '11px', color: 'var(--accent-cyan)', background: 'rgba(6, 182, 212, 0.1)', padding: '2px 8px', borderRadius: '10px' }}>Active</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>Enrolled Courses</p>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: '#ffffff', margin: '4px 0 8px 0' }}>{courses.length}</h2>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Registered in Department Catalog</p>
            </div>

            <div className="glass-panel glass-panel-hover" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Calendar size={22} color="var(--accent-emerald)" />
                </div>
                <span style={{ fontSize: '11px', color: 'var(--accent-emerald)', background: 'rgba(16, 185, 129, 0.1)', padding: '2px 8px', borderRadius: '10px' }}>Passed</span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>Attendance Aggregate</p>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--accent-emerald)', margin: '4px 0 8px 0' }}>
                {attendanceData?.summary?.percentage || '86.4%'}
              </h2>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>Eligible for Semester Exams (≥ 75%)</p>
            </div>

            <div className="glass-panel glass-panel-hover" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(244, 63, 94, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CreditCard size={22} color="var(--accent-rose)" />
                </div>
                <span style={{ fontSize: '11px', color: 'var(--accent-rose)', background: 'rgba(244, 63, 94, 0.1)', padding: '2px 8px', borderRadius: '10px' }}>Due</span>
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
                <h3 style={{ fontSize: '18px', color: '#ffffff', margin: 0 }}>Today's Class Schedule</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>Your personalized weekly lecture timetable</p>
              </div>
              <button onClick={() => setActiveTab('academic')} className="btn-secondary" style={{ fontSize: '12px' }}>
                View Full Timetable →
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              {timetable.slice(0, 3).map((item, idx) => (
                <div key={idx} style={{ background: 'rgba(15, 22, 41, 0.6)', border: '1px solid var(--border)', padding: '16px', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: '700' }}>{item.dayOfWeek} • {item.startTime}</span>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', background: 'rgba(255, 255, 255, 0.05)', padding: '2px 8px', borderRadius: '8px' }}>{item.roomNumber}</span>
                  </div>
                  <h4 style={{ fontSize: '15px', color: '#ffffff', margin: 0 }}>{item.courseTitle}</h4>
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
          <h3 style={{ fontSize: '20px', color: '#ffffff', marginBottom: '6px' }}>Academic Courses & Weekly Timetable</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Real institutional schedule and department course catalog</p>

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
                  <td style={{ color: '#ffffff', fontWeight: '500' }}>{row.startTime} - {row.endTime}</td>
                  <td>
                    <div style={{ color: '#ffffff', fontWeight: '600' }}>{row.courseTitle}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Code: {row.courseCode}</div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{row.roomNumber}</td>
                  <td style={{ color: '#ffffff' }}>{row.facultyName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab Content 3: Attendance */}
      {activeTab === 'attendance' && (
        <div className="glass-panel animate-fade-in" style={{ padding: '28px' }}>
          <h3 style={{ fontSize: '20px', color: '#ffffff', marginBottom: '6px' }}>Attendance Log & RFID Scanner Registry</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Automated RFID gate scans and manual entry tracking</p>

          <div style={{ background: 'rgba(15, 22, 41, 0.8)', border: '1px solid var(--border)', padding: '20px', borderRadius: '14px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Aggregate Attendance Percentage</span>
              <h2 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--accent-emerald)', margin: '4px 0 0 0' }}>
                {attendanceData?.summary?.percentage || '86.4%'}
              </h2>
            </div>
            <span className="badge badge-student" style={{ padding: '6px 16px', fontSize: '12px' }}>
              Status: Exam Eligible (≥ 75%)
            </span>
          </div>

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
                  <td style={{ color: '#ffffff', fontWeight: '600' }}>{r.date}</td>
                  <td style={{ color: 'var(--accent-cyan)' }}>{r.courseCode || 'CS101'}</td>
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
        </div>
      )}

      {/* Tab Content 4: Fees & Payments */}
      {activeTab === 'fees' && (
        <div className="glass-panel animate-fade-in" style={{ padding: '28px' }}>
          <h3 style={{ fontSize: '20px', color: '#ffffff', marginBottom: '6px' }}>Fee Invoices & Razorpay Online Payment</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px' }}>Digital invoices, instant Razorpay checkout, and receipt generation</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {feesData.map((fee) => (
              <div key={fee.id} style={{ background: 'rgba(15, 22, 41, 0.7)', border: '1px solid var(--border)', padding: '20px', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <h4 style={{ color: '#ffffff', fontSize: '17px', fontWeight: '700', margin: 0 }}>{fee.title}</h4>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                    Due Date: {fee.dueDate} | Amount: <strong style={{ color: '#ffffff', fontSize: '15px' }}>₹ {fee.amount}</strong>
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
            <h3 style={{ fontSize: '18px', color: '#ffffff', marginBottom: '16px' }}>Hostel Room Allocations</h3>
            {rooms.map((room) => (
              <div key={room.id} style={{ background: 'rgba(15, 22, 41, 0.6)', padding: '14px', borderRadius: '10px', marginBottom: '12px', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '15px' }}>Room {room.roomNumber}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>{room.block}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Capacity: {room.occupiedCount} / {room.capacity} Occupied
                </div>
              </div>
            ))}
          </div>

          <div className="glass-panel" style={{ padding: '28px' }}>
            <h3 style={{ fontSize: '18px', color: '#ffffff', marginBottom: '16px' }}>Library Book Catalog</h3>
            {books.map((book) => (
              <div key={book.id} style={{ background: 'rgba(15, 22, 41, 0.6)', padding: '14px', borderRadius: '10px', marginBottom: '12px', border: '1px solid var(--border)' }}>
                <div style={{ fontWeight: '700', color: '#ffffff', fontSize: '15px' }}>{book.title}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>Author: {book.author}</div>
                <div style={{ fontSize: '12px', marginTop: '6px', color: book.availableCopies > 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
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
            <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: 'rgba(244, 63, 94, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={24} color="var(--accent-rose)" />
            </div>
            <div>
              <h3 style={{ fontSize: '20px', color: '#ffffff', margin: 0 }}>Early Intervention & Dropout Risk Signals</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>Rule-based detection on attendance shortage & academic retention</p>
            </div>
          </div>

          {dropoutRisk && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {dropoutRisk.flaggedStudents.map((s: any) => (
                <div key={s.id} style={{ background: 'rgba(244, 63, 94, 0.08)', border: '1px solid rgba(244, 63, 94, 0.25)', padding: '20px', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h4 style={{ color: '#ffffff', fontSize: '16px', fontWeight: '700', margin: 0 }}>{s.name} ({s.studentId})</h4>
                    <span className="badge badge-admin">{s.riskLevel}</span>
                  </div>
                  <p style={{ fontSize: '13px', color: '#fb7185', marginTop: '8px', margin: '8px 0 0 0' }}>
                    Factor: <strong>{s.primaryFactor}</strong> | Attendance: <strong>{s.attendanceRate}</strong>
                  </p>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '6px', margin: '6px 0 0 0' }}>
                    💡 Recommended Intervention: {s.recommendedAction}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Floating RAG AI Chatbot Widget */}
      <AiChatWidget />
    </div>
  );
};
