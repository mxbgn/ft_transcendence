import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, flushPromises, type VueWrapper } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { createRouter, createMemoryHistory } from 'vue-router';
import CreateTaskPage from '@/pages/CreateTaskPage.vue';
import { Select } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import * as tasksApi from '@/api/mockTasks';
import * as authApi from '@/api/mock';
import { ApiError } from '@/api/client';
import type { Task, User } from '@/api/types';

vi.mock('@/api/mockTasks');
vi.mock('@/api/mock');

const user: User = {
  id: 7,
  email: 'ana@example.com',
  displayName: 'Ana',
  avatarUrl: null,
  balance: { available: 900, held: 100 },
};

const created: Task = {
  id: 6,
  creator: { id: 7, displayName: 'Ana' },
  worker: null,
  title: 'Walk my dog',
  description: 'Thirty minutes in the park.',
  category: 'Pets',
  bounty: 100,
  isRemote: true,
  locationText: null,
  status: 'OPEN',
  proof: null,
  createdAt: '2026-12-17T10:00:00.000Z',
  updatedAt: '2026-12-17T10:00:00.000Z',
};

function setup() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { render: () => null } },
      { path: '/tasks/new', component: CreateTaskPage },
    ],
  });
  const replace = vi.spyOn(router, 'replace');
  const wrapper = mount(CreateTaskPage, {
    global: { plugins: [createPinia(), router] },
  });
  return { wrapper, replace };
}

async function settle() {
  await flushPromises();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await flushPromises();
}

async function submit(wrapper: VueWrapper) {
  await wrapper.find('form').trigger('submit');
  await vi.waitFor(() => {
    expect(wrapper.find('button[type="submit"]').text()).toBe('Post task');
  });
  await flushPromises();
}

async function fillValidTask(wrapper: VueWrapper) {
  await wrapper.find('input[name="title"]').setValue('Walk my dog');
  await wrapper.find('textarea[name="description"]').setValue('Thirty minutes in the park.');
  wrapper.findComponent(Select).vm.$emit('update:modelValue', 'Pets');
  await wrapper.find('input[name="bounty"]').setValue('100');
}

describe('CreateTaskPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows errors when submitted empty', async () => {
    const { wrapper } = setup();

    await submit(wrapper);

    expect(wrapper.text()).toContain('Title must be at least 3 characters');
    expect(wrapper.text()).toContain('Description is required');
    expect(wrapper.text()).toContain('Please choose a category');
    expect(wrapper.text()).toContain('Bounty is required');
    expect(tasksApi.createTask).not.toHaveBeenCalled();
  });

  it('requires a location for on-site tasks', async () => {
    const { wrapper } = setup();
    await fillValidTask(wrapper);
    wrapper.findComponent(Switch).vm.$emit('update:modelValue', false);
    await settle();

    expect(wrapper.find('input[name="locationText"]').exists()).toBe(true);

    await submit(wrapper);

    expect(wrapper.text()).toContain('Location is required for on-site tasks');
    expect(tasksApi.createTask).not.toHaveBeenCalled();
  });

  it('creates the task, refreshes the user and goes home', async () => {
    vi.mocked(tasksApi.createTask).mockResolvedValueOnce(created);
    vi.mocked(authApi.me).mockResolvedValueOnce(user);
    const { wrapper, replace } = setup();
    await fillValidTask(wrapper);

    await submit(wrapper);

    expect(tasksApi.createTask).toHaveBeenCalledWith({
      title: 'Walk my dog',
      description: 'Thirty minutes in the park.',
      category: 'Pets',
      bounty: 100,
      isRemote: true,
      locationText: null,
    });
    expect(authApi.me).toHaveBeenCalled();
    expect(replace).toHaveBeenCalledWith('/');
  });

  it('shows an alert when credits are not enough', async () => {
    vi.mocked(tasksApi.createTask).mockRejectedValueOnce(
      new ApiError(409, 'Insufficient available credits'),
    );
    const { wrapper, replace } = setup();
    await fillValidTask(wrapper);

    await submit(wrapper);

    expect(wrapper.find('[role="alert"]').text()).toContain('enough available credits');
    expect(replace).not.toHaveBeenCalled();
  });
});
