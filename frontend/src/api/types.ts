export interface Balance {
  available: number;
  held: number;
}

export interface User {
  id: number;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  balance: Balance;
}

export interface RegisterBody {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

export type TaskStatus = 'OPEN' | 'ASSIGNED' | 'SUBMITTED' | 'COMPLETED' | 'DISPUTED' | 'CANCELLED';

export interface Proof {
  note: string;
  linkUrl: string | null;
  submittedAt: string;
}

export interface Task {
  id: number;
  creatorId: number;
  workerId: number | null;
  title: string;
  description: string;
  category: string;
  bounty: number;
  isRemote: boolean;
  locationText: string | null;
  status: TaskStatus;
  proof: Proof | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskBody {
  title: string;
  description: string;
  category: string;
  bounty: number;
  isRemote: boolean;
  locationText?: string | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface ListTasksQuery {
  page?: number;
  limit?: number;
  category?: string;
  isRemote?: boolean;
}
