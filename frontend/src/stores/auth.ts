import { ref, computed } from 'vue';
import { defineStore } from 'pinia';
import * as api from '@/api/mock';
import type { LoginBody, RegisterBody, User } from '@/api/types';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const isLoggedIn = computed(() => user.value !== null);

  async function register(body: RegisterBody) {
    user.value = await api.register(body);
  }

  async function login(body: LoginBody) {
    user.value = await api.login(body);
  }

  async function logout() {
    await api.logout();
    user.value = null;
  }

  async function fetchMe() {
    try {
      user.value = await api.me();
    } catch {
      user.value = null;
    }
  }

  function clearSession() {
    user.value = null;
  }

  return { user, isLoggedIn, register, login, logout, fetchMe, clearSession };
});
