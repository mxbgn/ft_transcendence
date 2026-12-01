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
