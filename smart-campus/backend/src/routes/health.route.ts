import { Hono } from 'hono';

export const healthRoute = new Hono();

healthRoute.get('/', (c) => {
  return c.json({
    status: 'online',
    system: 'Smart Campus Management System API',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    modules: ['auth', 'academic', 'attendance', 'fees', 'ai_assistant', 'hostel_library'],
  });
});
