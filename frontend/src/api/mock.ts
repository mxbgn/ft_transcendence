import type { LoginBody, RegisterBody, User } from './types';

let currentUser: User | null = null;

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

export async function register(body: RegisterBody): Promise<User> {
  await wait();
  if (body.email === 'taken@example.com')
    throw { statusCode: 409, message: 'Email already registered' };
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
  if (body.password !== 'secret123')
    throw { statusCode: 401, message: 'Invalid email or password' };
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
  if (!currentUser) throw { statusCode: 401, message: 'Unauthorized' };
  return currentUser;
}
