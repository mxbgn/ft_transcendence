<script setup lang="ts">
import { toTypedSchema } from '@vee-validate/zod';
import { loginSchema } from '@/api/schemas';
import { useForm } from 'vee-validate';
import { useAuthStore } from '@/stores/auth';
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/api/client';

const { handleSubmit, isSubmitting } = useForm({
  validationSchema: toTypedSchema(loginSchema),
});

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const serverError = ref<string | null>(null);

const onSubmit = handleSubmit(async (values) => {
  serverError.value = null;
  try {
    await auth.login(values);
    const redirect = route.query.redirect;
    await router.replace(typeof redirect === 'string' && redirect.startsWith('/') ? redirect : '/');
  } catch (err) {
    serverError.value =
      err instanceof ApiError && err.status === 401
        ? 'Invalid email or password'
        : 'Something went wrong. Please try again.';
  }
});
</script>

<template>
  <Card class="w-full max-w-sm mx-auto mt-24">
    <CardHeader>
      <CardTitle><h1 class="text-3xl font-bold">Log in</h1></CardTitle>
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
                <Input type="password" autocomplete="current-password" v-bind="componentField" />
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
          {{ isSubmitting ? 'Logging in…' : 'Log in' }}
        </Button>
        <p class="text-sm text-muted-foreground">
          No account?
          <RouterLink
            :to="{ name: 'register', query: route.query }"
            class="text-foreground underline underline-offset-4"
          >
            Sign up
          </RouterLink>
        </p>
      </CardFooter>
    </form>
  </Card>
</template>
