export interface FieldError {
  field: string;
  message: string;
}

export class ApiError extends Error {
  name = 'ApiError';
  readonly status: number;
  readonly errors?: FieldError[];

  constructor(status: number, message: string, errors?: FieldError[]) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const excludedPaths = ['/api/auth/refresh', '/api/auth/login', '/api/auth/register'];

interface ErrorBody {
  message?: string;
  errors?: FieldError[];
}

let sessionExpiredHandler: (() => void) | null = null;

export function onSessionExpired(handler: () => void) {
  sessionExpiredHandler = handler;
}

let refreshInProgress: Promise<void> | null = null;

function refreshSession(): Promise<void> {
  if (refreshInProgress) {
    return refreshInProgress;
  }
  refreshInProgress = requestOnce<void>('POST', '/api/auth/refresh').finally(() => {
    refreshInProgress = null;
  });
  return refreshInProgress;
}

async function requestOnce<T>(method: Method, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let data: ErrorBody = {};
    try {
      data = (await res.json()) as ErrorBody;
    } catch {
      // the error body wasn't JSON (e.g. an HTML error page); fall back to statusText below
    }
    throw new ApiError(res.status, data.message ?? res.statusText, data.errors);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return (await res.json()) as T;
}

export async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  try {
    return await requestOnce<T>(method, path, body);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401 && !excludedPaths.includes(path)) {
      try {
        await refreshSession();
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) sessionExpiredHandler?.();
        throw err;
      }
      return requestOnce<T>(method, path, body);
    }
    throw err;
  }
}
