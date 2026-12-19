import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils';
import { createPinia } from 'pinia';
import HomePage from '@/pages/HomePage.vue';
import * as api from '@/api/mockTasks';
import { ApiError } from '@/api/client';
import type { Paginated, Task } from '@/api/types';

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

function page(items: Task[]): Paginated<Task> {
  return { items, total: items.length, page: 1, limit: 20 };
}

function mountPage() {
  return mount(HomePage, {
    global: {
      plugins: [createPinia()],
      stubs: { RouterLink: RouterLinkStub },
    },
  });
}

describe('HomePage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows a loading message while tasks are loading', async () => {
    vi.mocked(api.listTasks).mockReturnValueOnce(new Promise<Paginated<Task>>(() => {}));

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('Loading tasks…');
    expect(wrapper.find('section').attributes('aria-busy')).toBe('true');
  });

  it('shows an alert when loading fails', async () => {
    vi.mocked(api.listTasks).mockRejectedValueOnce(new ApiError(500, 'Server error'));

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.find('[role="alert"]').text()).toBe('Server error');
  });

  it('shows an empty message when there are no tasks', async () => {
    vi.mocked(api.listTasks).mockResolvedValueOnce(page([]));

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('No tasks yet.');
    expect(wrapper.find('ul').exists()).toBe(false);
  });

  it('shows one card per task, each linking to its detail page', async () => {
    const second: Task = { ...task, id: 2, title: 'Help me move a sofa' };
    vi.mocked(api.listTasks).mockResolvedValueOnce(page([task, second]));

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.findAll('li')).toHaveLength(2);
    expect(wrapper.text()).toContain('Fix my website');
    expect(wrapper.text()).toContain('Help me move a sofa');
    const links = wrapper.findAllComponents(RouterLinkStub);
    expect(links[0]?.props('to')).toBe('/tasks/1');
    expect(links[1]?.props('to')).toBe('/tasks/2');
  });
});
