<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { request } from '@/api/client';

interface TerminusIndicator {
  status: 'up' | 'down' | string;
}

interface TerminusHealthResponse {
  status: 'ok' | 'error' | string;
  details?: Record<string, TerminusIndicator>;
  uptimeSeconds?: number;
}

interface BackupEntry {
  status: string;
  timestamp: string | null;
}

interface BackupHealthResponse {
  available: boolean;
  entry?: BackupEntry;
}

const health = ref<TerminusHealthResponse | null>(null);
const backup = ref<BackupHealthResponse | null>(null);
const loading = ref(true);
const error = ref<string | null>(null);

onMounted(async () => {
  try {
    const [healthRes, backupRes] = await Promise.all([
      request<TerminusHealthResponse>('GET', '/api/health'),
      request<BackupHealthResponse>('GET', '/api/health/backup').catch(
        () => ({ available: false }) as BackupHealthResponse,
      ),
    ]);
    health.value = healthRes;
    backup.value = backupRes;
  } catch {
    error.value = 'Unable to retrieve system status.';
  } finally {
    loading.value = false;
  }
});

const apiOperational = computed(() => health.value?.status === 'ok');
const dbOperational = computed(
  () => health.value?.details?.database?.status === 'up',
);

const formatUptime = (seconds: number | null | undefined) => {
  if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds < 0) {
    return 'Unknown';
  }
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  return `${days}d ${hours}h`;
};

const formatTimestamp = (value: string | null | undefined) => {
  if (!value) return 'Unknown';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
</script>

<template>
  <section class="mx-auto max-w-2xl space-y-6">
    <h1 class="text-2xl font-bold">System Status</h1>

    <p v-if="loading" class="text-muted-foreground">Loading status…</p>

    <p v-else-if="error" role="alert" class="text-destructive">
      {{ error }}
    </p>

    <template v-else-if="health">
      <Card>
        <CardHeader>
          <CardTitle class="text-lg">
            {{ apiOperational && dbOperational ? 'All systems operational' : 'Service disruption' }}
          </CardTitle>
        </CardHeader>
        <CardContent class="space-y-4 text-sm">
          <div class="flex justify-between">
            <span>API</span>
            <span>{{ apiOperational ? 'Operational' : 'Unavailable' }}</span>
          </div>

          <div class="flex justify-between">
            <span>Database</span>
            <span>{{ dbOperational ? 'Operational' : 'Unavailable' }}</span>
          </div>

          <div class="flex justify-between">
            <span>Uptime</span>
            <span class="tabular-nums">{{ formatUptime(health.uptimeSeconds) }}</span>
          </div>

          <div class="flex items-center justify-between gap-4 border-t border-border/50 pt-4">
            <span>Last backup</span>
            <span class="text-right text-muted-foreground tabular-nums">
              {{
                backup?.available && backup.entry
                  ? `${formatTimestamp(backup.entry.timestamp)} (${backup.entry.status})`
                  : 'No readable backup status entry found'
              }}
            </span>
          </div>
        </CardContent>
      </Card>
    </template>
  </section>
</template>
