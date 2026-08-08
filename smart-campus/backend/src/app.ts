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
import { errorHandler } from './middleware/errorHandler.js';

export const app = new Hono();

const apiStatus = (c: Context) => {
  return c.json({
    status: 'online',
    system: 'Smart Campus Management System API',
    version: '1.0.0',
  });
};

// Global Middleware
app.use('*', cors({
  origin: '*',
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

// Base endpoints for quick health checks
app.get('/', apiStatus);
app.get('/api', apiStatus);
app.get('/health', apiStatus);

// Route Mounts for All Core Campus Modules
app.route('/api/health', healthRoute);
app.route('/api/auth', authRoute);
app.route('/api/academic', academicRoute);
app.route('/api/attendance', attendanceRoute);
app.route('/api/fees', feesRoute);
app.route('/api/ai', aiRoute);
app.route('/api/campus', hostelLibraryRoute);
app.route('/api/analytics', analyticsRoute);

// Error Handler
app.onError(errorHandler);

// 404 Handler
app.notFound((c) => {
  return c.json({ error: 'Endpoint not found' }, 404);
});
