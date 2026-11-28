import { HTTPException } from 'hono/http-exception';
import type { Context } from 'hono';
import { ZodError } from 'zod';

export function errorHandler(err: Error, c: Context) {
  if (err instanceof ZodError) {
    return c.json(
      {
        error: err.issues
          .map((issue) => [issue.path.join('.'), issue.message].filter(Boolean).join(': '))
          .join('; '),
      },
      400,
    );
  }
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
  if (err instanceof SyntaxError) return c.json({ error: 'Invalid JSON request' }, 400);
  const cause = (err.cause ?? err) as { code?: string };
  if (cause.code === '42703' || cause.code === '42P01')
    return c.json({ error: 'Campus database setup is incomplete. The server operator must run the pending migrations.' }, 503);
  if (cause.code === '23505') return c.json({ error: 'A matching record already exists' }, 409);
  if (cause.code === '23503' || cause.code === '23514')
    return c.json({ error: 'This change conflicts with an existing campus record' }, 409);
  console.error('Campus request failed', { path: c.req.path, code: cause.code, type: err.name });
  return c.json({ error: 'The request could not be completed. Please try again.' }, 500);
}
