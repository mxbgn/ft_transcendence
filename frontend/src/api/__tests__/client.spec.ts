import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { request, onSessionExpired, ApiError } from '@/api/client';

const fetchMock = vi.fn<typeof fetch>();
const sessionExpired = vi.fn<() => void>();

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function empty(status: number) {
  return new Response(null, { status });
}

function calledPaths() {
  return fetchMock.mock.calls.map((call) => String(call[0]));
}

describe('client', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    sessionExpired.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    onSessionExpired(sessionExpired);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('basic requests', () => {
    it('sends JSON and returns the parsed response', async () => {
      fetchMock.mockResolvedValueOnce(json(200, { id: 7 }));

      const result = await request<{ id: number }>('POST', '/api/things', { name: 'x' });

      expect(result).toEqual({ id: 7 });
      expect(fetchMock).toHaveBeenCalledWith('/api/things', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'x' }),
      });
    });

    it('sends no body and no Content-Type without a body', async () => {
      fetchMock.mockResolvedValueOnce(json(200, { id: 7 }));

      await request('GET', '/api/things/7');

      const init = fetchMock.mock.calls[0]?.[1];
      expect(init?.body).toBeUndefined();
      expect(init?.headers).toBeUndefined();
    });

    it('returns undefined on 204', async () => {
      fetchMock.mockResolvedValueOnce(empty(204));

      const result = await request<void>('POST', '/api/auth/logout');

      expect(result).toBeUndefined();
    });
  });

  describe('errors', () => {
    it('throws an ApiError with status, message and field errors', async () => {
      fetchMock.mockResolvedValueOnce(
        json(400, {
          statusCode: 400,
          message: 'Validation failed',
          errors: [{ field: 'email', message: 'must be an email' }],
        }),
      );

      const err = await request('POST', '/api/auth/register', {}).catch((e: unknown) => e);

      expect(err).toBeInstanceOf(ApiError);
      expect(err).toMatchObject({
        status: 400,
        message: 'Validation failed',
        errors: [{ field: 'email', message: 'must be an email' }],
      });
    });

    it('falls back to statusText when the error body is not JSON', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response('<html>Bad Gateway</html>', { status: 502, statusText: 'Bad Gateway' }),
      );

      const err = await request('GET', '/api/things').catch((e: unknown) => e);

      expect(err).toBeInstanceOf(ApiError);
      expect(err).toMatchObject({ status: 502, message: 'Bad Gateway' });
      expect(sessionExpired).not.toHaveBeenCalled();
    });
  });

  describe('refresh on 401', () => {
    it('refreshes and retries once, then returns the data', async () => {
      fetchMock
        .mockResolvedValueOnce(json(401, { message: 'Unauthorized' }))
        .mockResolvedValueOnce(empty(204))
        .mockResolvedValueOnce(json(200, { id: 7 }));

      const result = await request<{ id: number }>('GET', '/api/auth/me');

      expect(result).toEqual({ id: 7 });
      expect(calledPaths()).toEqual(['/api/auth/me', '/api/auth/refresh', '/api/auth/me']);
      expect(sessionExpired).not.toHaveBeenCalled();
    });

    it('does not refresh on a 401 from login', async () => {
      fetchMock.mockResolvedValueOnce(json(401, { message: 'Invalid email or password' }));

      const err = await request('POST', '/api/auth/login', {}).catch((e: unknown) => e);

      expect(err).toMatchObject({ status: 401 });
      expect(calledPaths()).toEqual(['/api/auth/login']);
    });

    it('calls the session-expired handler when the refresh returns 401', async () => {
      fetchMock
        .mockResolvedValueOnce(json(401, { message: 'Unauthorized' }))
        .mockResolvedValueOnce(json(401, { message: 'Refresh token expired' }));

      const err = await request('GET', '/api/auth/me').catch((e: unknown) => e);

      expect(err).toMatchObject({ status: 401 });
      expect(sessionExpired).toHaveBeenCalledTimes(1);
      expect(calledPaths()).toEqual(['/api/auth/me', '/api/auth/refresh']);
    });

    it('does not log out when the refresh fails with a server error', async () => {
      fetchMock
        .mockResolvedValueOnce(json(401, { message: 'Unauthorized' }))
        .mockResolvedValueOnce(json(500, { message: 'Internal server error' }));

      const err = await request('GET', '/api/auth/me').catch((e: unknown) => e);

      expect(err).toMatchObject({ status: 500 });
      expect(sessionExpired).not.toHaveBeenCalled();
    });

    it('gives up when the retry gets another 401', async () => {
      fetchMock
        .mockResolvedValueOnce(json(401, { message: 'Unauthorized' }))
        .mockResolvedValueOnce(empty(204))
        .mockResolvedValueOnce(json(401, { message: 'Unauthorized' }));

      const err = await request('GET', '/api/auth/me').catch((e: unknown) => e);

      expect(err).toMatchObject({ status: 401 });
      expect(calledPaths()).toEqual(['/api/auth/me', '/api/auth/refresh', '/api/auth/me']);
    });

    it('shares one refresh between parallel 401s', async () => {
      let releaseRefresh: () => void = () => {};
      const seen: Record<string, number> = {};

      fetchMock.mockImplementation((input) => {
        const path = String(input);
        if (path === '/api/auth/refresh') {
          return new Promise<Response>((resolve) => {
            releaseRefresh = () => resolve(empty(204));
          });
        }
        seen[path] = (seen[path] ?? 0) + 1;
        return Promise.resolve(seen[path] === 1 ? json(401, {}) : json(200, { path }));
      });

      const both = Promise.all([request('GET', '/api/a'), request('GET', '/api/b')]);
      await new Promise((resolve) => setTimeout(resolve, 0));
      releaseRefresh();
      const results = await both;

      expect(results).toEqual([{ path: '/api/a' }, { path: '/api/b' }]);
      expect(calledPaths().filter((p) => p === '/api/auth/refresh')).toHaveLength(1);
    });
  });
});
