import { ref } from 'vue';
import { defineStore } from 'pinia';
import { ApiError } from '@/api/client';
import * as api from '@/api/mockTasks';
import type {
  CreateTaskBody,
  ListTasksQuery,
  SubmitTaskBody,
  Task,
  UpdateTaskBody,
} from '@/api/types';

function messageOf(err: unknown) {
  return err instanceof ApiError ? err.message : 'Something went wrong';
}

export const useTasksStore = defineStore('tasks', () => {
  const tasks = ref<Task[]>([]);
  const total = ref(0);
  const page = ref(1);
  const current = ref<Task | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  async function fetchTasks(query: ListTasksQuery = {}) {
    loading.value = true;
    error.value = null;
    try {
      const res = await api.listTasks(query);
      tasks.value = res.items;
      total.value = res.total;
      page.value = res.page;
    } catch (err) {
      error.value = messageOf(err);
    } finally {
      loading.value = false;
    }
  }

  async function fetchTask(id: number) {
    loading.value = true;
    error.value = null;
    current.value = null;
    try {
      current.value = await api.getTask(id);
    } catch (err) {
      error.value = messageOf(err);
    } finally {
      loading.value = false;
    }
  }

  async function createTask(body: CreateTaskBody) {
    const task = await api.createTask(body);
    tasks.value.unshift(task);
    total.value++;
    return task;
  }

  function applyUpdate(task: Task) {
    current.value = task;
    const index = tasks.value.findIndex((t) => t.id === task.id);
    if (index !== -1) {
      if (task.status === 'OPEN') {
        tasks.value[index] = task;
      } else {
        tasks.value.splice(index, 1);
        total.value--;
      }
    }
    return task;
  }

  async function acceptTask(id: number) {
    return applyUpdate(await api.acceptTask(id));
  }

  async function submitTask(id: number, body: SubmitTaskBody) {
    return applyUpdate(await api.submitTask(id, body));
  }

  async function approveTask(id: number) {
    return applyUpdate(await api.approveTask(id));
  }

  async function disputeTask(id: number) {
    return applyUpdate(await api.disputeTask(id));
  }

  async function cancelTask(id: number) {
    return applyUpdate(await api.cancelTask(id));
  }

  async function updateTask(id: number, body: UpdateTaskBody) {
    return applyUpdate(await api.updateTask(id, body));
  }

  return {
    tasks,
    total,
    page,
    current,
    loading,
    error,
    fetchTasks,
    fetchTask,
    createTask,
    acceptTask,
    submitTask,
    approveTask,
    disputeTask,
    cancelTask,
    updateTask,
  };
});
