<script setup lang="ts">
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { computed } from 'vue';

const router = useRouter();
const auth = useAuthStore();

const initials = computed(() => {
  const [first = '', second = ''] = (auth.user?.displayName ?? '').trim().split(/\s+/);
  if (second) return (first.charAt(0) + second.charAt(0)).toUpperCase();
  return first.slice(0, 2).toUpperCase();
});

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
      <div v-else class="flex items-center gap-2">
        <Button as-child>
          <RouterLink to="/tasks/new">Post a task</RouterLink>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="ghost" size="icon" class="rounded-full" aria-label="Account menu">
              <Avatar>
                <AvatarFallback>{{ initials }}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent class="w-56" align="end">
            <DropdownMenuLabel>
              <p class="font-medium">{{ auth.user.displayName }}</p>
              <p class="text-xs text-muted-foreground">{{ auth.user.balance.available }} credits</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem @select="onLogout">Log out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  </header>
</template>
