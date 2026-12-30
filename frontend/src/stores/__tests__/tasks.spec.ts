import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useTasksStore } from '@/stores/tasks';
import * as api from '@/api/mockTasks';
import { ApiError } from '@/api/client';
import type { CreateTaskBody, Paginated, Task } from '@/api/types';

vi.mock('@/api/mockTasks');

const task: Task = {
  id: 1,
  creator: { id: 2, displayName: 'Bob' },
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

function storeWithTask() {
  const store = useTasksStore();
  store.tasks = [task];
  store.total = 1;
  store.current = task;
  return store;
}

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
    const created: Task = { ...task, ...body, id: 6, creator: { id: 1, displayName: 'Ana' } };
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

  it('acceptTask updates current and removes the task from the open list', async () => {
    const store = storeWithTask();
    const accepted: Task = { ...task, status: 'ASSIGNED', worker: { id: 7, displayName: 'Ana' } };
    vi.mocked(api.acceptTask).mockResolvedValueOnce(accepted);

    await store.acceptTask(1);

    expect(api.acceptTask).toHaveBeenCalledWith(1);
    expect(store.current).toEqual(accepted);
    expect(store.tasks).toEqual([]);
    expect(store.total).toBe(0);
  });

  it('acceptTask throws on 409 and changes nothing', async () => {
    const store = storeWithTask();
    vi.mocked(api.acceptTask).mockRejectedValueOnce(new ApiError(409, 'Task is no longer OPEN'));

    await expect(store.acceptTask(1)).rejects.toMatchObject({ status: 409 });

    expect(store.current).toEqual(task);
    expect(store.tasks).toEqual([task]);
  });

  it('submitTask sends the proof and updates current', async () => {
    const store = storeWithTask();
    const proofBody = { note: 'Done', linkUrl: null };
    const submitted: Task = {
      ...task,
      status: 'SUBMITTED',
      proof: { note: 'Done', linkUrl: null, submittedAt: '2026-12-18T10:00:00.000Z' },
    };
    vi.mocked(api.submitTask).mockResolvedValueOnce(submitted);

    await store.submitTask(1, proofBody);

    expect(api.submitTask).toHaveBeenCalledWith(1, proofBody);
    expect(store.current).toEqual(submitted);
  });

  it('submitTask throws on 403', async () => {
    const store = storeWithTask();
    vi.mocked(api.submitTask).mockRejectedValueOnce(
      new ApiError(403, 'Current user is not the assigned worker'),
    );

    await expect(store.submitTask(1, { note: 'Done' })).rejects.toMatchObject({ status: 403 });

    expect(store.current).toEqual(task);
  });

  it('approveTask updates current to COMPLETED', async () => {
    const store = storeWithTask();
    const approved: Task = { ...task, status: 'COMPLETED' };
    vi.mocked(api.approveTask).mockResolvedValueOnce(approved);

    await store.approveTask(1);

    expect(store.current?.status).toBe('COMPLETED');
  });

  it('approveTask throws on 409', async () => {
    const store = storeWithTask();
    vi.mocked(api.approveTask).mockRejectedValueOnce(new ApiError(409, 'Task is not SUBMITTED'));

    await expect(store.approveTask(1)).rejects.toMatchObject({ status: 409 });

    expect(store.current).toEqual(task);
  });

  it('disputeTask updates current to DISPUTED', async () => {
    const store = storeWithTask();
    const disputed: Task = { ...task, status: 'DISPUTED' };
    vi.mocked(api.disputeTask).mockResolvedValueOnce(disputed);

    await store.disputeTask(1);

    expect(store.current?.status).toBe('DISPUTED');
  });

  it('disputeTask throws on 403', async () => {
    const store = storeWithTask();
    vi.mocked(api.disputeTask).mockRejectedValueOnce(
      new ApiError(403, 'Current user is not the task creator'),
    );

    await expect(store.disputeTask(1)).rejects.toMatchObject({ status: 403 });

    expect(store.current).toEqual(task);
  });

  it('cancelTask removes the task from the open list', async () => {
    const store = storeWithTask();
    const cancelled: Task = { ...task, status: 'CANCELLED' };
    vi.mocked(api.cancelTask).mockResolvedValueOnce(cancelled);

    await store.cancelTask(1);

    expect(store.current?.status).toBe('CANCELLED');
    expect(store.tasks).toEqual([]);
    expect(store.total).toBe(0);
  });

  it('cancelTask throws on 409', async () => {
    const store = storeWithTask();
    vi.mocked(api.cancelTask).mockRejectedValueOnce(new ApiError(409, 'Task is no longer OPEN'));

    await expect(store.cancelTask(1)).rejects.toMatchObject({ status: 409 });

    expect(store.tasks).toEqual([task]);
  });

  it('updateTask replaces the task in the list when it is still OPEN', async () => {
    const store = storeWithTask();
    const edited: Task = { ...task, title: 'Fix my whole website' };
    vi.mocked(api.updateTask).mockResolvedValueOnce(edited);

    await store.updateTask(1, { title: 'Fix my whole website' });

    expect(api.updateTask).toHaveBeenCalledWith(1, { title: 'Fix my whole website' });
    expect(store.current).toEqual(edited);
    expect(store.tasks).toEqual([edited]);
    expect(store.total).toBe(1);
  });

  it('updateTask throws on 400', async () => {
    const store = storeWithTask();
    vi.mocked(api.updateTask).mockRejectedValueOnce(
      new ApiError(400, 'Validation failed', [
        { field: 'locationText', message: 'Location is required for on-site tasks' },
      ]),
    );

    await expect(store.updateTask(1, { isRemote: false })).rejects.toMatchObject({ status: 400 });

    expect(store.current).toEqual(task);
  });
});
