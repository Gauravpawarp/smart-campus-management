import { Hono, type Context } from 'hono';
import { cors } from 'hono/cors';
import { authRoute } from './routes/auth.route.js';
import { academicRoute } from './routes/academic.route.js';
import { attendanceRoute } from './routes/attendance.route.js';
import { feesRoute } from './routes/fees.route.js';
import { aiRoute } from './routes/ai.route.js';
import { hostelLibraryRoute } from './routes/hostel_library.route.js';
import { analyticsRoute } from './routes/analytics.route.js';
import { healthRoute } from './routes/health.route.js';
import { siteConfigRoute } from './routes/siteConfig.route.js';
import { errorHandler } from './middleware/errorHandler.js';

export const app = new Hono();

const startTime = Date.now();

// Global Middleware
app.use('*', cors({
  origin: '*',
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

// ─── ROOT: Welcome & API directory ───
app.get('/', (c: Context) => {
  return c.json({
    system: 'Smart Campus Management System',
    version: '1.0.0',
    description: 'Institutional ERP backend serving auth, academics, attendance, fees, AI assistant, hostel, library, and analytics modules.',
    documentation: {
      health: '/health',
      api_index: '/api',
    },
    endpoints: {
      auth: '/api/auth',
      academic: '/api/academic',
      attendance: '/api/attendance',
      fees: '/api/fees',
      ai: '/api/ai',
      campus: '/api/campus',
      analytics: '/api/analytics',
    },
  });
});

// ─── /api: Full endpoint catalog ───
app.get('/api', (c: Context) => {
  return c.json({
    api: 'Smart Campus Management System API',
    version: '1.0.0',
    modules: {
      auth: {
        base: '/api/auth',
        endpoints: [
          { method: 'GET',  path: '/api/auth/departments',    description: 'List all departments' },
          { method: 'POST', path: '/api/auth/register',       description: 'Register a new user account' },
          { method: 'POST', path: '/api/auth/login',          description: 'Authenticate and get JWT tokens' },
          { method: 'POST', path: '/api/auth/refresh',        description: 'Refresh access token' },
          { method: 'GET',  path: '/api/auth/me',             description: 'Get current user profile', auth: true },
          { method: 'GET',  path: '/api/auth/pending-users',  description: 'List users awaiting approval', auth: 'admin | hod' },
          { method: 'POST', path: '/api/auth/approve-user',   description: 'Approve a pending user', auth: 'admin | hod' },
          { method: 'POST', path: '/api/auth/create-user',    description: 'Create user directly', auth: 'admin | hod' },
          { method: 'POST', path: '/api/auth/import-students',description: 'Bulk import students via CSV', auth: 'admin | hod' },
        ],
      },
      academic: {
        base: '/api/academic',
        endpoints: [
          { method: 'GET',  path: '/api/academic/courses',    description: 'List courses', auth: true },
          { method: 'POST', path: '/api/academic/courses',    description: 'Create a course', auth: 'admin | faculty' },
          { method: 'GET',  path: '/api/academic/timetable',  description: 'Get timetable', auth: true },
          { method: 'POST', path: '/api/academic/results',    description: 'Publish exam result', auth: 'admin | faculty' },
          { method: 'GET',  path: '/api/academic/results/me', description: 'Get student results', auth: true },
        ],
      },
      attendance: {
        base: '/api/attendance',
        endpoints: [
          { method: 'POST', path: '/api/attendance/record',       description: 'Record attendance', auth: 'faculty | admin' },
          { method: 'POST', path: '/api/attendance/webhook/rfid', description: 'RFID/biometric webhook', auth: false },
          { method: 'GET',  path: '/api/attendance/me',           description: 'Get student attendance', auth: true },
        ],
      },
      fees: {
        base: '/api/fees',
        endpoints: [
          { method: 'GET',  path: '/api/fees/me',                    description: 'Get student fee records', auth: true },
          { method: 'POST', path: '/api/fees/razorpay/create-order', description: 'Create Razorpay payment order', auth: true },
          { method: 'POST', path: '/api/fees/razorpay/verify',      description: 'Verify Razorpay payment', auth: true },
          { method: 'POST', path: '/api/fees/invoice',               description: 'Create fee invoice', auth: 'admin' },
        ],
      },
      ai: {
        base: '/api/ai',
        endpoints: [
          { method: 'POST', path: '/api/ai/chat',  description: 'Chat with AI assistant', auth: true },
          { method: 'POST', path: '/api/ai/index', description: 'Index a document for RAG', auth: 'admin' },
        ],
      },
      campus: {
        base: '/api/campus',
        endpoints: [
          { method: 'GET',  path: '/api/campus/hostel/rooms',     description: 'List hostel rooms', auth: true },
          { method: 'POST', path: '/api/campus/hostel/allocate',  description: 'Allocate a hostel room', auth: 'admin' },
          { method: 'GET',  path: '/api/campus/library/books',    description: 'Search library catalog', auth: true },
          { method: 'GET',  path: '/api/campus/library/my-issues',description: 'Get my issued books', auth: true },
          { method: 'POST', path: '/api/campus/library/issue',    description: 'Issue a book', auth: 'admin | faculty' },
        ],
      },
      analytics: {
        base: '/api/analytics',
        endpoints: [
          { method: 'GET', path: '/api/analytics/attendance-trends', description: 'Attendance trend analytics', auth: 'admin | faculty' },
          { method: 'GET', path: '/api/analytics/fee-report',        description: 'Fee collection report', auth: 'admin' },
          { method: 'GET', path: '/api/analytics/dropout-risk',      description: 'Dropout risk analysis', auth: 'admin | faculty' },
        ],
      },
    },
  });
});

// ─── /health: Live system health check ───
app.get('/health', (c: Context) => {
  const uptimeMs = Date.now() - startTime;
  const uptimeSeconds = Math.floor(uptimeMs / 1000);
  const hours = Math.floor(uptimeSeconds / 3600);
  const minutes = Math.floor((uptimeSeconds % 3600) / 60);
  const seconds = uptimeSeconds % 60;

  return c.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: `${hours}h ${minutes}m ${seconds}s`,
    uptimeMs,
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    modules: {
      auth:       { status: 'operational', path: '/api/auth' },
      academic:   { status: 'operational', path: '/api/academic' },
      attendance: { status: 'operational', path: '/api/attendance' },
      fees:       { status: 'operational', path: '/api/fees' },
      ai:         { status: 'operational', path: '/api/ai' },
      campus:     { status: 'operational', path: '/api/campus' },
      analytics:  { status: 'operational', path: '/api/analytics' },
    },
    memory: {
      heapUsedMB: +(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2),
      heapTotalMB: +(process.memoryUsage().heapTotal / 1024 / 1024).toFixed(2),
      rssMB: +(process.memoryUsage().rss / 1024 / 1024).toFixed(2),
    },
  });
});

// ─── Route Mounts for All Core Campus Modules ───
app.route('/api/health', healthRoute);
app.route('/api/auth', authRoute);
app.route('/api/academic', academicRoute);
app.route('/api/attendance', attendanceRoute);
app.route('/api/fees', feesRoute);
app.route('/api/ai', aiRoute);
app.route('/api/campus', hostelLibraryRoute);
app.route('/api/analytics', analyticsRoute);
app.route('/api/site-config', siteConfigRoute);

// Error Handler
app.onError(errorHandler);

// 404 Handler
app.notFound((c) => {
  return c.json({
    error: 'Endpoint not found',
    message: `No route matches ${c.req.method} ${c.req.path}`,
    hint: 'Visit /api for a full list of available endpoints',
  }, 404);
});

