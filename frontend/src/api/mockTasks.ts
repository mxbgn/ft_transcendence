import { ApiError } from './client';
import { getCurrentUser } from './mock';
import type { CreateTaskBody, ListTasksQuery, Paginated, Task } from './types';

function wait(ms = 300) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

const tasks: Task[] = [
  {
    id: 1,
    creatorId: 2,
    workerId: null,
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
    creatorId: 3,
    workerId: null,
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
    creatorId: 2,
    workerId: null,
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
    creatorId: 3,
    workerId: 2,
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
    creatorId: 2,
    workerId: 3,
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
];

let nextId = tasks.length + 1;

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
    items: matching.slice(start, start + limit).map((task) => ({ ...task })),
    total: matching.length,
    page,
    limit,
  };
}

export async function getTask(id: number): Promise<Task> {
  await wait();
  const task = tasks.find((t) => t.id === id);
  if (!task) throw new ApiError(404, 'Task not found');
  return { ...task };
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
    creatorId: user.id,
    workerId: null,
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
  return { ...task };
}
