<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useTasksStore } from '@/stores/tasks';
import type { TaskStatus } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/stores/auth';

const route = useRoute();
const tasks = useTasksStore();
const auth = useAuthStore();

const id = computed(() => Number(route.params.id));
const isValidId = computed(() => Number.isInteger(id.value) && id.value > 0);

watch(
  id,
  () => {
    if (isValidId.value) tasks.fetchTask(id.value);
  },
  { immediate: true },
);

const statusLabels: Record<TaskStatus, string> = {
  OPEN: 'Open',
  ASSIGNED: 'In progress',
  SUBMITTED: 'Waiting for review',
  COMPLETED: 'Completed',
  DISPUTED: 'Disputed',
  CANCELLED: 'Cancelled',
};

const statusVariants: Record<TaskStatus, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  OPEN: 'default',
  ASSIGNED: 'secondary',
  SUBMITTED: 'secondary',
  COMPLETED: 'outline',
  DISPUTED: 'destructive',
  CANCELLED: 'outline',
};

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });
function formatDate(iso: string) {
  return dateFormat.format(new Date(iso));
}

const proofLink = computed(() => {
  const url = tasks.current?.proof?.linkUrl;
  return url && /^https?:\/\//i.test(url) ? url : null;
});

const status = computed(() => tasks.current?.status);
const isLoggedIn = computed(() => auth.user !== null);
const isCreator = computed(
  () => auth.user !== null && tasks.current?.creator.id === auth.user.id,
);
const isWorker = computed(
  () => auth.user !== null && tasks.current?.worker?.id === auth.user.id,
);

const canAccept = computed(() => status.value === 'OPEN' && isLoggedIn.value && !isCreator.value);
const showLoginToAccept = computed(() => status.value === 'OPEN' && !isLoggedIn.value);
const canCancel = computed(() => status.value === 'OPEN' && isCreator.value);
const canSubmit = computed(() => status.value === 'ASSIGNED' && isWorker.value);
const canReview = computed(() => status.value === 'SUBMITTED' && isCreator.value);
</script>

<template>
  <section class="mx-auto max-w-2xl" :aria-busy="tasks.loading">
    <template v-if="!isValidId">
      <h1 class="mb-4 text-2xl font-bold">Task not found</h1>
      <Button as-child variant="outline"><RouterLink to="/">Back to tasks</RouterLink></Button>
    </template>

    <p v-else-if="tasks.loading" role="status" class="text-muted-foreground">Loading task…</p>

    <template v-else-if="tasks.error">
      <h1 class="mb-2 text-2xl font-bold">Couldn’t load this task</h1>
      <p role="alert" class="mb-4 text-destructive">{{ tasks.error }}</p>
      <Button as-child variant="outline"><RouterLink to="/">Back to tasks</RouterLink></Button>
    </template>

    <article v-else-if="tasks.current" class="flex flex-col gap-6">
	  <pre class="text-xs">{{ { isCreator, isWorker, canAccept, canCancel, canSubmit, canReview } }}</pre>
      <header class="flex flex-col gap-3">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <h1 class="text-2xl font-bold">{{ tasks.current.title }}</h1>
          <Badge :variant="statusVariants[tasks.current.status]">
            {{ statusLabels[tasks.current.status] }}
          </Badge>
        </div>
        <div class="flex flex-wrap gap-2">
          <Badge variant="secondary">{{ tasks.current.category }}</Badge>
          <Badge variant="outline">
            {{ tasks.current.isRemote ? 'Remote' : tasks.current.locationText }}
          </Badge>
        </div>
        <p class="text-2xl font-semibold">{{ tasks.current.bounty }} credits</p>
      </header>

      <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        <dt class="text-muted-foreground">Posted by</dt>
        <dd>{{ tasks.current.creator.displayName }}</dd>
        <dt class="text-muted-foreground">Worker</dt>
        <dd>{{ tasks.current.worker?.displayName ?? 'Not assigned yet' }}</dd>
        <dt class="text-muted-foreground">Posted</dt>
        <dd>
          <time :datetime="tasks.current.createdAt">{{ formatDate(tasks.current.createdAt) }}</time>
        </dd>
        <dt class="text-muted-foreground">Last update</dt>
        <dd>
          <time :datetime="tasks.current.updatedAt">{{ formatDate(tasks.current.updatedAt) }}</time>
        </dd>
      </dl>

      <section aria-labelledby="description-heading">
        <h2 id="description-heading" class="mb-2 text-lg font-semibold">Description</h2>
        <p class="whitespace-pre-line">{{ tasks.current.description }}</p>
      </section>

      <section v-if="tasks.current.proof" aria-labelledby="proof-heading" class="rounded-lg border p-4">
        <h2 id="proof-heading" class="mb-2 text-lg font-semibold">Proof of completion</h2>
        <p class="whitespace-pre-line">{{ tasks.current.proof.note }}</p>
        <a
          v-if="proofLink"
          :href="proofLink"
          target="_blank"
          rel="noopener noreferrer"
          class="mt-2 inline-block underline underline-offset-4"
        >
          Open the submitted work<span class="sr-only"> (opens in a new tab)</span>
        </a>
        <p class="mt-2 text-sm text-muted-foreground">
          Submitted
          <time :datetime="tasks.current.proof.submittedAt">
            {{ formatDate(tasks.current.proof.submittedAt) }}
          </time>
        </p>
      </section>
    </article>
  </section>
</template>