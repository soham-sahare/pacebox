import type { SessionData } from '../../types/telemetry';
import puneSession20261219 from './pune-kartdrome-2026-12-19.json';

/**
 * Add future sessions here (newest/oldest order doesn't matter — they auto-sort by `dateIso`).
 */
const RAW_SESSIONS: SessionData[] = [
  puneSession20261219 as unknown as SessionData,
];

export type DateSortOrder = 'newest' | 'oldest';

export function sortSessionsByDate(sessions: SessionData[], order: DateSortOrder = 'newest'): SessionData[] {
  return [...sessions].sort((a, b) => {
    const diff = new Date(a.dateIso).getTime() - new Date(b.dateIso).getTime();
    return order === 'newest' ? -diff : diff;
  });
}

export interface SessionDateGroup {
  dateKey: string;       // e.g. "2026-12-19"
  dateDisplay: string;   // e.g. "19 Dec 2026"
  sessions: SessionData[];
  bestLapMs: number;
}

export function groupSessionsByDate(sessions: SessionData[], order: DateSortOrder = 'newest'): SessionDateGroup[] {
  const sorted = sortSessionsByDate(sessions, order);
  const map = new Map<string, SessionDateGroup>();
  for (const s of sorted) {
    const key = s.dateIso.slice(0, 10);
    if (!map.has(key)) {
      map.set(key, {
        dateKey: key,
        dateDisplay: s.dateDisplay,
        sessions: [],
        bestLapMs: s.bestLapMs,
      });
    }
    const g = map.get(key)!;
    g.sessions.push(s);
    g.bestLapMs = Math.min(g.bestLapMs, s.bestLapMs);
  }
  return Array.from(map.values());
}

export const SESSIONS: SessionData[] = sortSessionsByDate(RAW_SESSIONS, 'newest');
