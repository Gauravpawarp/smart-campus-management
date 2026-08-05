import { Context } from 'hono';
import { ZodError } from 'zod';

export function errorHandler(err: Error, c: Context) {
  console.error('[Error Handler]:', err);

  if (err instanceof ZodError) {
    return c.json(
      {
        error: 'Validation Failed',
        details: err.errors.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        })),
      },
      400
    );
  }

  return c.json(
    {
      error: err.message || 'Internal Server Error',
    },
    500
  );
}
