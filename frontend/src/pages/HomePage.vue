<script setup lang="ts">
import { onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { useTasksStore } from '@/stores/tasks';
import TaskCard from '@/components/tasks/TaskCard.vue';

const tasks = useTasksStore();

onMounted(() => {
  tasks.fetchTasks();
});
</script>

<template>
  <section aria-labelledby="tasks-heading" :aria-busy="tasks.loading">
    <div class="mb-6 flex items-center justify-between gap-4">
      <h1 id="tasks-heading" class="text-2xl font-bold">Tasks</h1>
      <RouterLink
        to="/status"
        class="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        System status
      </RouterLink>
    </div>

    <p v-if="tasks.loading" class="text-muted-foreground">Loading tasks…</p>

    <p v-else-if="tasks.error" role="alert" class="text-destructive">
      {{ tasks.error }}
    </p>

    <p v-else-if="tasks.tasks.length === 0" class="text-muted-foreground">No tasks yet.</p>

    <ul v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="task in tasks.tasks" :key="task.id">
        <TaskCard :task="task" />
      </li>
    </ul>
  </section>
</template>
