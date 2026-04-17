export type User = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

export type StoredUser = User & {
  passwordHash: string;
};

export type PunchType = 'in' | 'out';

export type PunchRecord = {
  id: string;
  userId: string;
  type: PunchType;
  timestamp: string;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  address?: string | null;
};

export type DaySummary = {
  date: string;
  punches: PunchRecord[];
  totalMinutes: number;
};
