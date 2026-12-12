<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod';
import { registerSchema } from '@/api/schemas';
import { useForm } from 'vee-validate';
import { useAuthStore } from '@/stores/auth';
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/api/client';
import type { RegisterForm } from '@/api/schemas';

const { handleSubmit, isSubmitting, setFieldError } = useForm({
  validationSchema: toTypedSchema(registerSchema),
});

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const serverError = ref<string | null>(null);

const onSubmit = handleSubmit(async (values) => {
  serverError.value = null;
  try {
    await auth.register(values);
    const redirect = route.query.redirect;
    await router.replace(typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/');
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      setFieldError('email', 'This email is already registered');
    } else if (err instanceof ApiError && err.status === 400 && err.errors?.length) {
      for (const fieldError of err.errors) {
        setFieldError(fieldError.field as keyof RegisterForm, fieldError.message);
      }
    } else {
      serverError.value = 'Something went wrong. Please try again.';
    }
  }
});
</script>

<template>
  <Card class="w-full max-w-sm mx-auto mt-24">
    <CardHeader>
      <CardTitle><h1 class="text-3xl font-bold">Sign up</h1></CardTitle>
    </CardHeader>
    <form @submit="onSubmit">
      <CardContent>
        <div class="grid w-full gap-4">
          <FormField v-slot="{ componentField }" name="email">
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="ana@example.com"
                  autocomplete="email"
                  v-bind="componentField"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="password">
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input type="password" autocomplete="new-password" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="displayName">
            <FormItem>
              <FormLabel>Display name</FormLabel>
              <FormControl>
                <Input type="text" autocomplete="nickname" v-bind="componentField" />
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
          {{ isSubmitting ? 'Signing up…' : 'Sign up' }}
        </Button>
        <p class="text-sm text-muted-foreground">
          Already have an account?
          <RouterLink
            :to="{ name: 'login', query: route.query }"
            class="text-foreground underline underline-offset-4"
          >
            Log in
          </RouterLink>
        </p>
      </CardFooter>
    </form>
  </Card>
</template>
