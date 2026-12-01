<script setup lang="ts">
import { Button } from '@/components/ui/button';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const auth = useAuthStore();

async function onLogout() {
  await auth.logout();
  await router.replace('/login');
}
</script>
<template>
  <header class="border-b">
    <nav class="mx-auto flex max-w-5xl items-center justify-between p-4" aria-label="Main">
      <RouterLink to="/" class="text-lg font-semibold">Task Marketplace</RouterLink>
      <div v-if="!auth.user" class="flex gap-2">
        <Button variant="ghost" as-child><RouterLink to="/login">Log in</RouterLink></Button>
        <Button as-child><RouterLink to="/register">Sign up</RouterLink></Button>
      </div>
      <div v-else class="flex gap-2">
        <span> {{ auth.user.displayName }} </span>
        <span> {{ auth.user.balance.available }} credits </span>
        <Button variant="outline" @click="onLogout">Log out</Button>
      </div>
    </nav>
  </header>
</template>
