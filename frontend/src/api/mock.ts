import type { LoginBody, RegisterBody, User } from './types';
import { ApiError } from './client';

let currentUser: User | null = null;

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

export async function register(body: RegisterBody): Promise<User> {
  await wait();
  if (body.email === 'taken@example.com') throw new ApiError(409, 'Email already registered');
  currentUser = {
    id: 7,
    email: body.email,
    displayName: body.displayName,
    avatarUrl: null,
    balance: { available: 1000, held: 0 },
  };
  return currentUser;
}

export async function login(body: LoginBody): Promise<User> {
  await wait();
  if (body.password !== 'secret123') throw new ApiError(401, 'Invalid email or password');
  currentUser = {
    id: 7,
    email: body.email,
    displayName: 'Ana',
    avatarUrl: null,
    balance: { available: 1000, held: 0 },
  };
  return currentUser;
}

export async function logout(): Promise<void> {
  await wait(100);
  currentUser = null;
}

export async function me(): Promise<User> {
  await wait(100);
  if (!currentUser) throw new ApiError(401, 'Unauthorized');
  return { ...currentUser, balance: { ...currentUser.balance } };
}

export function getCurrentUser() {
  return currentUser;
}
