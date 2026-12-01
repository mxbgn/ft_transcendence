<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';

const auth = useAuthStore();
const status = ref('checking…');

onMounted(async () => {
  try {
    const res = await fetch('/api/hello');
    status.value = res.ok ? (await res.json()).message : `error ${res.status}`;
  } catch {
    status.value = 'unreachable';
  }
});

async function tempLogin() {
  await auth.login({ email: 'ana@example.com', password: 'secret123' });
}
</script>

<template>
  <h1 class="text-2xl font-bold">Tasks</h1>
  <p>Backend: {{ status }}</p>
  <Button v-if="!auth.isLoggedIn" @click="tempLogin">Temporary log in</Button>
</template>
