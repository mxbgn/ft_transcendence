<script setup lang="ts">
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import { submitProofSchema } from '@/api/schemas';
import type { SubmitTaskBody } from '@/api/types';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

defineProps<{ busy: boolean }>();
const linkPlaceholder = 'https://';
const emit = defineEmits<{ submit: [body: SubmitTaskBody] }>();

const { handleSubmit } = useForm({
  validationSchema: toTypedSchema(submitProofSchema),
  initialValues: { note: '', linkUrl: '' },
});

const onSubmit = handleSubmit((form) => {
  emit('submit', { note: form.note, linkUrl: form.linkUrl ? form.linkUrl : null });
});
</script>

<template>
  <form class="flex w-full flex-col gap-4" @submit="onSubmit">
    <FormField v-slot="{ componentField }" name="note">
      <FormItem>
        <FormLabel>What did you do?</FormLabel>
        <FormControl>
          <Textarea rows="4" v-bind="componentField" />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <FormField v-slot="{ componentField }" name="linkUrl">
      <FormItem>
        <FormLabel>Link to your work (optional)</FormLabel>
        <FormControl>
          <Input type="url" :placeholder="linkPlaceholder" v-bind="componentField" />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <Button type="submit" class="self-start" :disabled="busy">
      {{ busy ? 'Submitting…' : 'Submit proof' }}
    </Button>
  </form>
</template>
