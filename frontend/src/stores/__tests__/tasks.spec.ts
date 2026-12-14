import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useTasksStore } from '@/stores/tasks';
import * as api from '@/api/mockTasks';
import { ApiError } from '@/api/client';
import type { CreateTaskBody, Paginated, Task } from '@/api/types';

vi.mock('@/api/mockTasks');

const task: Task = {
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
};

const onePage: Paginated<Task> = { items: [task], total: 1, page: 1, limit: 20 };

const body: CreateTaskBody = {
  title: 'Walk my dog',
  description: 'Thirty minutes in the park.',
  category: 'Pets',
  bounty: 15,
  isRemote: false,
  locationText: 'Heilbronn',
};

describe('tasks store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.resetAllMocks();
  });

  it('fetchTasks fills tasks, total and page', async () => {
    const store = useTasksStore();
    vi.mocked(api.listTasks).mockResolvedValueOnce(onePage);

    await store.fetchTasks();

    expect(store.tasks).toEqual([task]);
    expect(store.total).toBe(1);
    expect(store.page).toBe(1);
    expect(store.loading).toBe(false);
    expect(store.error).toBeNull();
  });

  it('fetchTasks sets loading while waiting', async () => {
    const store = useTasksStore();
    vi.mocked(api.listTasks).mockResolvedValueOnce(onePage);

    const promise = store.fetchTasks();
    expect(store.loading).toBe(true);

    await promise;
    expect(store.loading).toBe(false);
  });

  it('fetchTasks sets error when the request fails', async () => {
    const store = useTasksStore();
    vi.mocked(api.listTasks).mockRejectedValueOnce(new ApiError(500, 'Server error'));

    await store.fetchTasks();

    expect(store.error).toBe('Server error');
    expect(store.tasks).toEqual([]);
    expect(store.loading).toBe(false);
  });

  it('fetchTask fills current', async () => {
    const store = useTasksStore();
    vi.mocked(api.getTask).mockResolvedValueOnce(task);

    await store.fetchTask(1);

    expect(api.getTask).toHaveBeenCalledWith(1);
    expect(store.current).toEqual(task);
  });

  it('fetchTask sets error when the task does not exist', async () => {
    const store = useTasksStore();
    vi.mocked(api.getTask).mockRejectedValueOnce(new ApiError(404, 'Task not found'));

    await store.fetchTask(99);

    expect(store.error).toBe('Task not found');
    expect(store.current).toBeNull();
  });

  it('createTask adds the new task at the start of the list', async () => {
    const store = useTasksStore();
    store.tasks = [task];
    store.total = 1;
    const created: Task = { ...task, ...body, id: 6, creatorId: 1 };
    vi.mocked(api.createTask).mockResolvedValueOnce(created);

    const result = await store.createTask(body);

    expect(result).toEqual(created);
    expect(store.tasks[0]).toEqual(created);
    expect(store.tasks).toHaveLength(2);
    expect(store.total).toBe(2);
  });

  it('createTask throws and leaves the list unchanged on error', async () => {
    const store = useTasksStore();
    store.tasks = [task];
    vi.mocked(api.createTask).mockRejectedValueOnce(
      new ApiError(409, 'Insufficient available credits'),
    );

    await expect(store.createTask(body)).rejects.toMatchObject({ status: 409 });

    expect(store.tasks).toEqual([task]);
  });
});
