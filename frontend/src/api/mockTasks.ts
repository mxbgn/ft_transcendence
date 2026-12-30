import { ApiError } from './client';
import { getCurrentUser } from './mock';
import type {
  CreateTaskBody,
  ListTasksQuery,
  Paginated,
  SubmitTaskBody,
  Task,
  TaskUser,
  UpdateTaskBody,
} from './types';

function wait(ms = 300) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

const bob: TaskUser = { id: 2, displayName: 'Bob' };
const carla: TaskUser = { id: 3, displayName: 'Carla' };
const ana: TaskUser = { id: 7, displayName: 'Ana' };

const tasks: Task[] = [
  {
    id: 1,
    creator: bob,
    worker: null,
    title: 'Fix my website',
    description: 'Fix the navigation menu on mobile devices.',
    category: 'Programming',
    bounty: 100,
    isRemote: true,
    locationText: null,
    status: 'OPEN',
    proof: null,
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  {
    id: 2,
    creator: carla,
    worker: null,
    title: 'Help me move a sofa',
    description: 'Carry a sofa from the 3rd floor to a van. Takes about 30 minutes.',
    category: 'Moving',
    bounty: 40,
    isRemote: false,
    locationText: 'Heilbronn, Bahnhofstraße 12',
    status: 'OPEN',
    proof: null,
    createdAt: '2026-12-11T09:30:00.000Z',
    updatedAt: '2026-12-11T09:30:00.000Z',
  },
  {
    id: 3,
    creator: bob,
    worker: null,
    title: 'Translate a short text to Spanish',
    description: 'About 300 words, a product description for an online shop.',
    category: 'Writing',
    bounty: 60,
    isRemote: true,
    locationText: null,
    status: 'OPEN',
    proof: null,
    createdAt: '2026-12-12T15:00:00.000Z',
    updatedAt: '2026-12-12T15:00:00.000Z',
  },
  {
    id: 4,
    creator: bob,
    worker: carla,
    title: 'Design a logo',
    description: 'Simple logo for a bakery, two color versions.',
    category: 'Design',
    bounty: 150,
    isRemote: true,
    locationText: null,
    status: 'ASSIGNED',
    proof: null,
    createdAt: '2026-12-09T12:00:00.000Z',
    updatedAt: '2026-12-10T08:00:00.000Z',
  },
  {
    id: 5,
    creator: bob,
    worker: null,
    title: 'Proofread my CV',
    description: 'Check grammar and spelling, one page.',
    category: 'Writing',
    bounty: 20,
    isRemote: true,
    locationText: null,
    status: 'COMPLETED',
    proof: {
      note: 'Fixed 12 typos and two grammar issues.',
      linkUrl: null,
      submittedAt: '2026-12-08T18:00:00.000Z',
    },
    createdAt: '2026-12-07T10:00:00.000Z',
    updatedAt: '2026-12-08T19:00:00.000Z',
  },
  {
    id: 6,
    creator: ana,
    worker: null,
    title: 'Water my plants',
    description: 'Twice next week, keys at the neighbour.',
    category: 'Errands',
    bounty: 15,
    isRemote: false,
    locationText: 'Heilbronn, Kaiserstraße 3',
    status: 'OPEN',
    proof: null,
    createdAt: '2026-12-13T08:00:00.000Z',
    updatedAt: '2026-12-13T08:00:00.000Z',
  },
  {
    id: 7,
    creator: ana,
    worker: bob,
    title: 'Write a cover letter',
    description: 'One page, for a junior developer job.',
    category: 'Writing',
    bounty: 30,
    isRemote: true,
    locationText: null,
    status: 'SUBMITTED',
    proof: {
      note: 'Draft is in the shared doc.',
      linkUrl: 'https://example.com/cover-letter',
      submittedAt: '2026-12-14T17:00:00.000Z',
    },
    createdAt: '2026-12-12T09:00:00.000Z',
    updatedAt: '2026-12-14T17:00:00.000Z',
  },
];

let nextId = tasks.length + 1;

function requireUser() {
  const user = getCurrentUser();
  if (!user) throw new ApiError(401, 'Unauthorized');
  return user;
}

function findTask(id: number) {
  const task = tasks.find((t) => t.id === id);
  if (!task) throw new ApiError(404, 'Task not found');
  return task;
}

function view(task: Task): Task {
  const user = getCurrentUser();
  const canSeeProof = user !== null && (task.creator.id === user.id || task.worker?.id === user.id);
  return { ...task, proof: canSeeProof ? task.proof : null };
}

function touch(task: Task) {
  task.updatedAt = new Date().toISOString();
}

export async function listTasks(query: ListTasksQuery = {}): Promise<Paginated<Task>> {
  await wait();
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const matching = tasks
    .filter((task) => task.status === 'OPEN')
    .filter((task) => query.category === undefined || task.category === query.category)
    .filter((task) => query.isRemote === undefined || task.isRemote === query.isRemote)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const start = (page - 1) * limit;
  return {
    items: matching.slice(start, start + limit).map(view),
    total: matching.length,
    page,
    limit,
  };
}

export async function getTask(id: number): Promise<Task> {
  await wait();
  const task = tasks.find((t) => t.id === id);
  if (!task) throw new ApiError(404, 'Task not found');
  return view(task);
}

export async function createTask(body: CreateTaskBody): Promise<Task> {
  await wait();
  const user = getCurrentUser();
  if (!user) throw new ApiError(401, 'Unauthorized');
  if (body.bounty > user.balance.available) {
    throw new ApiError(409, 'Insufficient available credits');
  }
  const now = new Date().toISOString();
  const task: Task = {
    id: nextId++,
    creator: { id: user.id, displayName: user.displayName },
    worker: null,
    title: body.title,
    description: body.description,
    category: body.category,
    bounty: body.bounty,
    isRemote: body.isRemote,
    locationText: body.locationText ?? null,
    status: 'OPEN',
    proof: null,
    createdAt: now,
    updatedAt: now,
  };
  tasks.push(task);
  user.balance.available -= body.bounty;
  user.balance.held += body.bounty;
  return view(task);
}

export async function acceptTask(id: number): Promise<Task> {
  await wait();
  const user = requireUser();
  const task = findTask(id);
  if (task.creator.id === user.id) throw new ApiError(403, 'Creator cannot accept their own task');
  if (task.status !== 'OPEN') throw new ApiError(409, 'Task is no longer OPEN');
  task.worker = { id: user.id, displayName: user.displayName };
  task.status = 'ASSIGNED';
  touch(task);
  return view(task);
}

export async function submitTask(id: number, body: SubmitTaskBody): Promise<Task> {
  await wait();
  const user = requireUser();
  const task = findTask(id);
  if (task.worker?.id !== user.id)
    throw new ApiError(403, 'Current user is not the assigned worker');
  if (task.status !== 'ASSIGNED') throw new ApiError(409, 'Task is not ASSIGNED');
  const now = new Date().toISOString();
  task.proof = { note: body.note, linkUrl: body.linkUrl ?? null, submittedAt: now };
  task.status = 'SUBMITTED';
  task.updatedAt = now;
  return view(task);
}

export async function approveTask(id: number): Promise<Task> {
  await wait();
  const user = requireUser();
  const task = findTask(id);
  if (task.creator.id !== user.id) throw new ApiError(403, 'Current user is not the task creator');
  if (task.status !== 'SUBMITTED') throw new ApiError(409, 'Task is not SUBMITTED');
  task.status = 'COMPLETED';
  user.balance.held = Math.max(0, user.balance.held - task.bounty);
  touch(task);
  return view(task);
}

export async function disputeTask(id: number): Promise<Task> {
  await wait();
  const user = requireUser();
  const task = findTask(id);
  if (task.creator.id !== user.id) throw new ApiError(403, 'Current user is not the task creator');
  if (task.status !== 'SUBMITTED') throw new ApiError(409, 'Task is not SUBMITTED');
  task.status = 'DISPUTED';
  touch(task);
  return view(task);
}

export async function cancelTask(id: number): Promise<Task> {
  await wait();
  const user = requireUser();
  const task = findTask(id);
  if (task.creator.id !== user.id) throw new ApiError(403, 'Current user is not the task creator');
  if (task.status !== 'OPEN') throw new ApiError(409, 'Task is no longer OPEN');
  task.status = 'CANCELLED';
  user.balance.held = Math.max(0, user.balance.held - task.bounty);
  user.balance.available += task.bounty;
  touch(task);
  return view(task);
}

export async function updateTask(id: number, body: UpdateTaskBody): Promise<Task> {
  await wait();
  const user = requireUser();
  const task = findTask(id);
  if (task.creator.id !== user.id) throw new ApiError(403, 'Current user is not the task creator');
  if (task.status !== 'OPEN') throw new ApiError(409, 'Task is no longer OPEN');
  if (Object.keys(body).length === 0) {
    throw new ApiError(400, 'At least one editable field is required');
  }
  const next = { ...task, ...body };
  if (!next.isRemote && !next.locationText) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'locationText', message: 'Location is required for on-site tasks' },
    ]);
  }
  Object.assign(task, body);
  if (task.isRemote) task.locationText = null;
  touch(task);
  return view(task);
}
