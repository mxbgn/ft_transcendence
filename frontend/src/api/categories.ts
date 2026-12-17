export const TASK_CATEGORIES = [
  'Programming',
  'Design',
  'Writing',
  'Translation',
  'Tutoring',
  'Moving',
  'Cleaning',
  'Repairs',
  'Errands',
  'Pets',
  'Other',
] as const;

export type TaskCategory = (typeof TASK_CATEGORIES)[number];
