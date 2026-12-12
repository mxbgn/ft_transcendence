import { describe, it, expect, beforeEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import App from '../App.vue';
import router from '@/router';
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

describe('App', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('shows the header with login links when logged out', async () => {
    vi.mocked(api.me).mockRejectedValue(new ApiError(401, 'Unauthorized'));
    const pinia = createPinia();
    setActivePinia(pinia);

    await router.push('/');
    await router.isReady();

    const wrapper = mount(App, {
      global: { plugins: [pinia, router] },
    });
    await flushPromises();

    expect(wrapper.text()).toContain('Task Marketplace');
    expect(wrapper.text()).toContain('Log in');
    expect(wrapper.text()).toContain('Sign up');
  });

  it('shows the account menu with initials when logged in', async () => {
    const pinia = createPinia();
    setActivePinia(pinia);
    useAuthStore().user = ana;

    await router.push('/');
    await router.isReady();

    const wrapper = mount(App, {
      global: { plugins: [pinia, router] },
    });
    await flushPromises();

    const trigger = wrapper.find('button[aria-label="Account menu"]');
    expect(trigger.exists()).toBe(true);
    expect(trigger.text()).toBe('AN');
    expect(wrapper.text()).not.toContain('Log in');
    expect(wrapper.text()).not.toContain('Sign up');
  });
});
