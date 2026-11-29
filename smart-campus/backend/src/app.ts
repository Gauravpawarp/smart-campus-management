import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { bodyLimit } from 'hono/body-limit';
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
app.use(
  '*',
  cors({
    origin: (origin) =>
      (process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173')
        .split(',')
        .map((s) => s.trim())
        .includes(origin)
        ? origin
        : '',
    allowHeaders: ['Content-Type', 'Authorization', 'X-Institute-Code', 'X-Master-Passcode'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  }),
);
app.use(
  '/api/*',
  async (c, next) => {
    const upload = c.req.method === 'POST' && c.req.path === '/api/ai/documents';
    if (upload) return next();
    return bodyLimit({
      maxSize: 2 * 1024 * 1024,
      onError: (context) => context.json({ error: 'Request exceeds 2 MB' }, 413),
    })(c, next);
  },
);
const modules = {
  auth: authRoute,
  academic: academicRoute,
  attendance: attendanceRoute,
  fees: feesRoute,
  ai: aiRoute,
  campus: hostelLibraryRoute,
  analytics: analyticsRoute,
  'site-config': siteConfigRoute,
};
for (const [path, routes] of Object.entries(modules)) app.route('/api/' + path, routes);
app.route('/api/health', healthRoute);
app.route('/health', healthRoute);
app.get('/', (c) =>
  c.json({
    system: 'Smart Campus Management System',
    version: '1.0.0',
    documentation: { health: '/health', api_index: '/api' },
    endpoints: Object.fromEntries(Object.keys(modules).map((name) => [name, '/api/' + name])),
  }),
);
app.get('/api', (c) =>
  c.json({
    api: 'Smart Campus Management System API',
    version: '1.0.0',
    modules: Object.fromEntries(
      Object.entries(modules).map(([name, router]) => {
        const base = '/api/' + name;
        const endpoints = new Map(
          router.routes.map((route) => [
            route.method + ' ' + route.path,
            { method: route.method, path: base + (route.path === '/' ? '' : route.path) },
          ]),
        );
        return [name, { base, endpoints: [...endpoints.values()] }];
      }),
    ),
  }),
);
app.onError(errorHandler);
app.notFound((c) => c.json({ error: 'Endpoint not found', path: c.req.path }, 404));
