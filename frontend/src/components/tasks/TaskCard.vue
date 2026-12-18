<script setup lang="ts">
import { computed } from 'vue';
import type { Task } from '@/api/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

const props = defineProps<{ task: Task }>();

const createdAt = computed(() =>
  new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(props.task.createdAt)),
);
</script>

<template>
  <Card
    class="relative transition-shadow hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring"
  >
    <CardHeader class="gap-2">
      <CardTitle>
        <h2 class="text-lg">
          <RouterLink
            :to="`/tasks/${task.id}`"
            class="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {{ task.title }}
          </RouterLink>
        </h2>
      </CardTitle>
      <div class="flex flex-wrap gap-2">
        <Badge variant="secondary">{{ task.category }}</Badge>
        <Badge variant="outline">{{ task.isRemote ? 'Remote' : task.locationText }}</Badge>
      </div>
    </CardHeader>
    <CardContent>
      <p class="text-xl font-semibold">{{ task.bounty }} credits</p>
    </CardContent>
    <CardFooter>
      <p class="text-sm text-muted-foreground">
        Posted <time :datetime="task.createdAt">{{ createdAt }}</time> by
        {{ task.creator.displayName }}
      </p>
    </CardFooter>
  </Card>
</template>
