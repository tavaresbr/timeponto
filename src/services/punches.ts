import { StorageKeys, readJson, writeJson } from './storage';
import type { DaySummary, PunchRecord, PunchType } from '../types';

export async function listPunches(userId: string): Promise<PunchRecord[]> {
  const all = await readJson<PunchRecord[]>(StorageKeys.Punches, []);
  return all
    .filter((p) => p.userId === userId)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export async function addPunch(record: Omit<PunchRecord, 'id'>): Promise<PunchRecord> {
  const all = await readJson<PunchRecord[]>(StorageKeys.Punches, []);
  const punch: PunchRecord = {
    ...record,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  };
  await writeJson(StorageKeys.Punches, [...all, punch]);
  return punch;
}

export function nextPunchType(punches: PunchRecord[]): PunchType {
  const last = punches[0];
  if (!last) return 'in';
  return last.type === 'in' ? 'out' : 'in';
}

export function groupByDay(punches: PunchRecord[]): DaySummary[] {
  const byDay = new Map<string, PunchRecord[]>();
  for (const p of punches) {
    const date = p.timestamp.slice(0, 10);
    const bucket = byDay.get(date) ?? [];
    bucket.push(p);
    byDay.set(date, bucket);
  }

  const summaries: DaySummary[] = [];
  for (const [date, dayPunches] of byDay.entries()) {
    const sorted = [...dayPunches].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    let totalMs = 0;
    let openIn: PunchRecord | null = null;
    for (const p of sorted) {
      if (p.type === 'in') {
        openIn = p;
      } else if (openIn) {
        totalMs += new Date(p.timestamp).getTime() - new Date(openIn.timestamp).getTime();
        openIn = null;
      }
    }
    summaries.push({
      date,
      punches: sorted.reverse(),
      totalMinutes: Math.round(totalMs / 60000),
    });
  }

  return summaries.sort((a, b) => b.date.localeCompare(a.date));
}

export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, '0')}h${m.toString().padStart(2, '0')}`;
}
