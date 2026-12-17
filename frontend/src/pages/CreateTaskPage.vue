<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import { createTaskSchema } from '@/api/schemas';
import type { CreateTaskForm } from '@/api/schemas';
import { TASK_CATEGORIES } from '@/api/categories';
import { useTasksStore } from '@/stores/tasks';
import { useAuthStore } from '@/stores/auth';
import { ApiError } from '@/api/client';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';

const { handleSubmit, isSubmitting, setFieldError, values } = useForm({
  validationSchema: toTypedSchema(createTaskSchema),
  initialValues: {
    title: '',
    description: '',
    isRemote: true,
    locationText: '',
  },
});

const tasks = useTasksStore();
const auth = useAuthStore();
const router = useRouter();

const serverError = ref<string | null>(null);

const onSubmit = handleSubmit(async (form) => {
  serverError.value = null;
  try {
    await tasks.createTask({
      ...form,
      locationText: form.isRemote ? null : (form.locationText ?? null),
    });
    await auth.fetchMe();
    await router.replace('/');
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      serverError.value = 'You don’t have enough available credits for this bounty.';
    } else if (err instanceof ApiError && err.status === 400 && err.errors?.length) {
      for (const fieldError of err.errors) {
        setFieldError(fieldError.field as keyof CreateTaskForm, fieldError.message);
      }
    } else {
      serverError.value = 'Something went wrong. Please try again.';
    }
  }
});
</script>

<template>
  <Card class="mx-auto mt-8 w-full max-w-lg">
    <CardHeader>
      <CardTitle><h1 class="text-3xl font-bold">Post a task</h1></CardTitle>
    </CardHeader>
    <form @submit="onSubmit">
      <CardContent>
        <div class="grid w-full gap-4">
          <FormField v-slot="{ componentField }" name="title">
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input type="text" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="description">
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea rows="5" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="category">
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select v-bind="componentField">
                <FormControl>
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="category in TASK_CATEGORIES" :key="category" :value="category">
                    {{ category }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="bounty">
            <FormItem>
              <FormLabel>Bounty (credits)</FormLabel>
              <FormControl>
                <Input type="number" min="1" step="1" inputmode="numeric" v-bind="componentField" />
              </FormControl>
              <FormDescription>
                You have {{ auth.user?.balance.available ?? 0 }} credits available.
              </FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ value, handleChange }" type="checkbox" name="isRemote">
            <FormItem class="flex flex-row items-center justify-between rounded-lg border p-3">
              <FormLabel>Remote task</FormLabel>
              <FormControl>
                <Switch :model-value="value" @update:model-value="handleChange" />
              </FormControl>
            </FormItem>
          </FormField>

          <FormField v-if="!values.isRemote" v-slot="{ componentField }" name="locationText">
            <FormItem>
              <FormLabel>Location</FormLabel>
              <FormControl>
                <Input type="text" autocomplete="street-address" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>
      </CardContent>
      <CardFooter class="flex flex-col gap-2">
        <p v-if="serverError" role="alert" class="w-full text-sm text-destructive">
          {{ serverError }}
        </p>
        <Button class="w-full" type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? 'Posting…' : 'Post task' }}
        </Button>
      </CardFooter>
    </form>
  </Card>
</template>
