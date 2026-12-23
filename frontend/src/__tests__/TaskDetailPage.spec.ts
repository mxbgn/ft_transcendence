import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createMemoryHistory } from 'vue-router';
import TaskDetailPage from '@/pages/TaskDetailPage.vue';
import { useAuthStore } from '@/stores/auth';
import * as tasksApi from '@/api/mockTasks';
import { ApiError } from '@/api/client';
import type { Task, User } from '@/api/types';

vi.mock('@/api/mockTasks');
vi.mock('@/api/mock');

const ana: User = {
  id: 7,
  email: 'ana@example.com',
  displayName: 'Ana',
  avatarUrl: null,
  balance: { available: 1000, held: 0 },
};

const openTask: Task = {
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

async function setup(path: string, user: User | null, task: Task = openTask) {
  vi.mocked(tasksApi.getTask).mockResolvedValue(task);

  const pinia = createPinia();
  setActivePinia(pinia);
  useAuthStore().user = user;

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { render: () => null } },
      { path: '/login', name: 'login', component: { render: () => null } },
      { path: '/tasks/:id', component: TaskDetailPage },
    ],
  });
  await router.push(path);
  await router.isReady();

  const wrapper = mount(TaskDetailPage, { global: { plugins: [pinia, router] } });
  await flushPromises();
  return wrapper;
}

function button(wrapper: VueWrapper, text: string) {
  return wrapper.findAll('button').find((b) => b.text() === text);
}

describe('TaskDetailPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows the task details', async () => {
    const wrapper = await setup('/tasks/1', null);

    expect(tasksApi.getTask).toHaveBeenCalledWith(1);
    expect(wrapper.find('h1').text()).toBe('Fix my website');
    expect(wrapper.text()).toContain('Open');
    expect(wrapper.text()).toContain('100 credits');
    expect(wrapper.text()).toContain('Bob');
    expect(wrapper.text()).toContain('Not assigned yet');
  });

  it('shows "Task not found" for an invalid id without calling the API', async () => {
    const wrapper = await setup('/tasks/abc', null);

    expect(tasksApi.getTask).not.toHaveBeenCalled();
    expect(wrapper.find('h1').text()).toBe('Task not found');
  });

  it('shows the API error when the task cannot be loaded', async () => {
    vi.mocked(tasksApi.getTask).mockRejectedValue(new ApiError(404, 'Task not found'));
    const pinia = createPinia();
    setActivePinia(pinia);
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/tasks/:id', component: TaskDetailPage }],
    });
    await router.push('/tasks/99');
    await router.isReady();

    const wrapper = mount(TaskDetailPage, { global: { plugins: [pinia, router] } });
    await flushPromises();

    expect(wrapper.find('[role="alert"]').text()).toBe('Task not found');
  });

  it('asks logged-out visitors to log in instead of showing Accept', async () => {
    const wrapper = await setup('/tasks/1', null);

    expect(wrapper.text()).toContain('Log in to accept');
    expect(button(wrapper, 'Accept task')).toBeUndefined();
  });

  it('shows Accept to a logged-in user who is not the creator', async () => {
    const wrapper = await setup('/tasks/1', ana);

    expect(button(wrapper, 'Accept task')).toBeDefined();
    expect(button(wrapper, 'Cancel task')).toBeUndefined();
  });

  it('shows Cancel but not Accept to the creator of an open task', async () => {
    const ownTask: Task = { ...openTask, creator: { id: 7, displayName: 'Ana' } };
    const wrapper = await setup('/tasks/1', ana, ownTask);

    expect(button(wrapper, 'Cancel task')).toBeDefined();
    expect(button(wrapper, 'Accept task')).toBeUndefined();
  });

  it('shows Approve, Dispute and the proof to the creator of a submitted task', async () => {
    const submitted: Task = {
      ...openTask,
      creator: { id: 7, displayName: 'Ana' },
      worker: { id: 2, displayName: 'Bob' },
      status: 'SUBMITTED',
      proof: {
        note: 'All done',
        linkUrl: 'https://example.com',
        submittedAt: '2026-12-11T10:00:00.000Z',
      },
    };
    const wrapper = await setup('/tasks/1', ana, submitted);

    expect(button(wrapper, 'Approve')).toBeDefined();
    expect(button(wrapper, 'Dispute')).toBeDefined();
    expect(wrapper.text()).toContain('All done');
    expect(wrapper.find('a[href="https://example.com"]').exists()).toBe(true);
  });

  it('shows the proof form to the worker of an assigned task', async () => {
    const assigned: Task = {
      ...openTask,
      worker: { id: 7, displayName: 'Ana' },
      status: 'ASSIGNED',
    };
    const wrapper = await setup('/tasks/1', ana, assigned);

    expect(wrapper.text()).toContain('What did you do?');
    expect(button(wrapper, 'Submit proof')).toBeDefined();
  });

  it('accepts a task and shows the new status', async () => {
    const accepted: Task = {
      ...openTask,
      status: 'ASSIGNED',
      worker: { id: 7, displayName: 'Ana' },
    };
    vi.mocked(tasksApi.acceptTask).mockResolvedValueOnce(accepted);
    const wrapper = await setup('/tasks/1', ana);

    await button(wrapper, 'Accept task')?.trigger('click');
    await flushPromises();

    expect(tasksApi.acceptTask).toHaveBeenCalledWith(1);
    expect(wrapper.find('[role="status"]').text()).toBe('You accepted this task.');
    expect(wrapper.text()).toContain('In progress');
    expect(button(wrapper, 'Accept task')).toBeUndefined();
  });

  it('reloads the task and explains when accepting hits a 409', async () => {
    vi.mocked(tasksApi.acceptTask).mockRejectedValueOnce(
      new ApiError(409, 'Task is no longer OPEN'),
    );
    const wrapper = await setup('/tasks/1', ana);

    await button(wrapper, 'Accept task')?.trigger('click');
    await flushPromises();

    expect(tasksApi.getTask).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[role="alert"]').text()).toContain('changed in the meantime');
  });
});
