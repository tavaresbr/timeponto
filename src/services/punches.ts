import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import type { DaySummary, PunchRecord, PunchType } from '../types';

const PUNCHES = 'punches';

function mapDoc(id: string, data: Record<string, unknown>): PunchRecord {
  const ts = data.timestamp;
  const timestamp =
    ts instanceof Timestamp ? ts.toDate().toISOString() : String(ts ?? new Date().toISOString());
  return {
    id,
    userId: String(data.userId),
    type: data.type as PunchType,
    timestamp,
    latitude: (data.latitude as number | null) ?? null,
    longitude: (data.longitude as number | null) ?? null,
    accuracy: (data.accuracy as number | null) ?? null,
    address: (data.address as string | null | undefined) ?? null,
  };
}

export async function listPunches(userId: string): Promise<PunchRecord[]> {
  const q = query(
    collection(db, PUNCHES),
    where('userId', '==', userId),
    orderBy('timestamp', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapDoc(d.id, d.data()));
}

export async function addPunch(record: Omit<PunchRecord, 'id'>): Promise<PunchRecord> {
  const docRef = await addDoc(collection(db, PUNCHES), {
    userId: record.userId,
    type: record.type,
    timestamp: Timestamp.fromDate(new Date(record.timestamp)),
    latitude: record.latitude,
    longitude: record.longitude,
    accuracy: record.accuracy,
    address: record.address ?? null,
  });
  return { ...record, id: docRef.id };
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
