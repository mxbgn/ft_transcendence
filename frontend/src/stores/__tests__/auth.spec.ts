import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useAuthStore } from '@/stores/auth';
import * as api from '@/api/mock';
import type { User } from '@/api/types';
import { ApiError } from '@/api/client';

vi.mock('@/api/mock');

const ana: User = {
  id: 7,
  email: 'ana@example.com',
  displayName: 'Ana',
  avatarUrl: null,
  balance: { available: 1000, held: 0 },
};

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.resetAllMocks();
  });

  it('starts logged out', () => {
    const auth = useAuthStore();

    expect(auth.user).toBeNull();
    expect(auth.isLoggedIn).toBe(false);
  });

  it('login sets the user', async () => {
    const auth = useAuthStore();
    vi.mocked(api.login).mockResolvedValue(ana);

    await auth.login({ email: 'ana@example.com', password: 'secret123' });

    expect(api.login).toHaveBeenCalledWith({ email: 'ana@example.com', password: 'secret123' });
    expect(auth.user).toEqual(ana);
    expect(auth.isLoggedIn).toBe(true);
  });

  it('register sets the user', async () => {
    const auth = useAuthStore();
    vi.mocked(api.register).mockResolvedValue(ana);
    const body = { email: 'ana@example.com', password: 'secret123', displayName: 'Ana' };

    await auth.register(body);

    expect(api.register).toHaveBeenCalledWith(body);
    expect(auth.user).toEqual(ana);
    expect(auth.isLoggedIn).toBe(true);
  });

  it('logout clears the user', async () => {
    const auth = useAuthStore();
    auth.user = ana;

    await auth.logout();

    expect(api.logout).toHaveBeenCalled();
    expect(auth.user).toBeNull();
    expect(auth.isLoggedIn).toBe(false);
  });

  it('login error is passed through and user stays null', async () => {
    const auth = useAuthStore();
    vi.mocked(api.login).mockRejectedValue(new ApiError(401, 'Invalid email or password'));

    await expect(auth.login({ email: 'ana@example.com', password: 'wrong' })).rejects.toMatchObject(
      { status: 401 },
    );

    expect(auth.user).toBeNull();
    expect(auth.isLoggedIn).toBe(false);
  });

  it('fetchMe failure sets the user to null without throwing', async () => {
    const auth = useAuthStore();
    auth.user = ana;
    vi.mocked(api.me).mockRejectedValue(new ApiError(401, 'Unauthorized'));

    await auth.fetchMe();

    expect(auth.user).toBeNull();
    expect(auth.isLoggedIn).toBe(false);
  });

  it('fetchMe success sets the user', async () => {
    const auth = useAuthStore();
    vi.mocked(api.me).mockResolvedValue(ana);

    await auth.fetchMe();

    expect(auth.user).toEqual(ana);
    expect(auth.isLoggedIn).toBe(true);
  });
});
