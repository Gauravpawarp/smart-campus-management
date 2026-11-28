import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export function fail(status: ContentfulStatusCode, message: string): never {
  throw new HTTPException(status, { message });
}

export function required<T>(value: T | undefined | null, message: string): T {
  if (value == null) fail(404, message);
  return value;
}
