import { z } from 'zod';
import { TASK_CATEGORIES } from './categories';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address')
    .max(254, 'Email is too long'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters'),
  displayName: z
    .string()
    .trim()
    .min(3, 'Display name must be at least 3 characters')
    .max(20, 'Display name must be at most 20 characters'),
});

export const createTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(100, 'Title is too long'),
    description: z
      .string()
      .trim()
      .min(1, 'Description is required')
      .max(2000, 'Description is too long'),
    category: z.enum(TASK_CATEGORIES, { message: 'Please choose a category' }),
    bounty: z.coerce
      .number({ message: 'Bounty is required' })
      .int('Bounty must be a whole number')
      .positive('Bounty must be greater than 0'),
    isRemote: z.boolean(),
    locationText: z.string().trim().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.isRemote && !data.locationText) {
      ctx.addIssue({
        code: 'custom',
        path: ['locationText'],
        message: 'Location is required for on-site tasks',
      });
    }
  });

export type LoginForm = z.infer<typeof loginSchema>;
export type RegisterForm = z.infer<typeof registerSchema>;
export type CreateTaskForm = z.infer<typeof createTaskSchema>;

export const submitProofSchema = z.object({
  note: z.string().trim().min(1, 'Describe what you did'),
  linkUrl: z
    .string()
    .trim()
    .refine((value) => value === '' || /^https?:\/\/\S+$/i.test(value), {
      message: 'Enter a link starting with http:// or https://',
    })
    .optional(),
});

export type SubmitProofForm = z.infer<typeof submitProofSchema>;
