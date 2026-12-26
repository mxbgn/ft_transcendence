<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useTasksStore } from '@/stores/tasks';
import { useAuthStore } from '@/stores/auth';
import { ApiError } from '@/api/client';
import type { SubmitTaskBody, TaskStatus } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import SubmitProofForm from '@/components/tasks/SubmitProofForm.vue';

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
const isCreator = computed(() => auth.user !== null && tasks.current?.creator.id === auth.user.id);
const isWorker = computed(() => auth.user !== null && tasks.current?.worker?.id === auth.user.id);

const canAccept = computed(() => status.value === 'OPEN' && isLoggedIn.value && !isCreator.value);
const showLoginToAccept = computed(() => status.value === 'OPEN' && !isLoggedIn.value);
const canCancel = computed(() => status.value === 'OPEN' && isCreator.value);
const canSubmit = computed(() => status.value === 'ASSIGNED' && isWorker.value);
const canReview = computed(() => status.value === 'SUBMITTED' && isCreator.value);

const busy = ref(false);
const actionMessage = ref('');
const actionError = ref<string | null>(null);

const hasActions = computed(
  () =>
    canAccept.value ||
    showLoginToAccept.value ||
    canCancel.value ||
    canSubmit.value ||
    canReview.value,
);

const loginLink = computed(() => ({ name: 'login', query: { redirect: route.fullPath } }));

async function runAction(action: () => Promise<unknown>, success: string, refreshBalance = false) {
  busy.value = true;
  actionMessage.value = '';
  actionError.value = null;
  try {
    await action();
    actionMessage.value = success;
    if (refreshBalance) await auth.fetchMe();
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      actionError.value = 'This task changed in the meantime. It has been reloaded.';
      await tasks.fetchTask(id.value);
    } else if (err instanceof ApiError && err.status === 403) {
      actionError.value = 'You are not allowed to do this.';
    } else {
      actionError.value = 'Something went wrong. Please try again.';
    }
  } finally {
    busy.value = false;
  }
}

const onAccept = () => runAction(() => tasks.acceptTask(id.value), 'You accepted this task.');
const onCancel = () =>
  runAction(
    () => tasks.cancelTask(id.value),
    'Task cancelled. The bounty is back in your balance.',
    true,
  );
const onApprove = () =>
  runAction(
    () => tasks.approveTask(id.value),
    'Work approved. The bounty was paid to the worker.',
    true,
  );
const onDispute = () => runAction(() => tasks.disputeTask(id.value), 'Work disputed.');
const onSubmitProof = (body: SubmitTaskBody) =>
  runAction(
    () => tasks.submitTask(id.value, body),
    'Proof submitted. Waiting for the creator to review it.',
  );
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

      <div>
        <p role="status" class="text-sm text-green-700 dark:text-green-400">{{ actionMessage }}</p>
        <p v-if="actionError" role="alert" class="text-sm text-destructive">{{ actionError }}</p>
      </div>

      <section
        v-if="hasActions"
        aria-labelledby="actions-heading"
        class="flex flex-col gap-3 rounded-lg border p-4"
      >
        <h2 id="actions-heading" class="text-lg font-semibold">Actions</h2>
        <div class="flex flex-wrap gap-2">
          <Button v-if="canAccept" :disabled="busy" @click="onAccept">
            {{ busy ? 'Accepting…' : 'Accept task' }}
          </Button>

          <Button v-if="showLoginToAccept" as-child>
            <RouterLink :to="loginLink">Log in to accept</RouterLink>
          </Button>

          <AlertDialog v-if="canCancel">
            <AlertDialogTrigger as-child>
              <Button variant="outline" :disabled="busy">Cancel task</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel this task?</AlertDialogTitle>
                <AlertDialogDescription>
                  The task will be closed and the {{ tasks.current.bounty }} credits go back to your
                  available balance. This can't be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep task</AlertDialogCancel>
                <AlertDialogAction @click="onCancel">Cancel task</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <template v-if="canReview">
            <AlertDialog>
              <AlertDialogTrigger as-child>
                <Button :disabled="busy">Approve</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Approve this work?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {{ tasks.current.worker?.displayName }} will receive the
                    {{ tasks.current.bounty }} credits. This can't be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Not yet</AlertDialogCancel>
                  <AlertDialogAction @click="onApprove">Approve</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <AlertDialog>
              <AlertDialogTrigger as-child>
                <Button variant="destructive" :disabled="busy">Dispute</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Dispute this work?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The credits stay held and the task is marked as disputed. This can't be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Go back</AlertDialogCancel>
                  <AlertDialogAction @click="onDispute">Dispute</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </template>
        </div>
        <SubmitProofForm v-if="canSubmit" :busy="busy" @submit="onSubmitProof" />
      </section>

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

      <section
        v-if="tasks.current.proof"
        aria-labelledby="proof-heading"
        class="rounded-lg border p-4"
      >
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
