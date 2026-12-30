// Port of iOS StrengthTrend.swift. Each lift is measured against its own
// baseline, capped at +/-100%, then averaged with equal weight.
import type { ExerciseLog } from "@/types";

export interface LiftHistory {
  id: string;
  name: string;
  /** heaviest weight per local day, keyed by start-of-day time */
  sessions: { day: number; weight: number }[];
}
export interface TrendPoint {
  date: number;
  averageChange: number;
  liftsUp: number;
  liftsCompared: number;
  recordsToDate: number;
}
export interface LiftChange {
  id: string;
  name: string;
  startWeight: number;
  currentWeight: number;
  change: number;
}
export interface StrengthTrend {
  points: TrendPoint[];
  personalRecords: number;
  lifts: LiftChange[];
  uncountedLifts: number;
}

export const startOfDay = (value: string | number | Date) => new Date(value).setHours(0, 0, 0, 0);

export function liftHistories(logs: ExerciseLog[], exercises: { id: string; name: string }[]): LiftHistory[] {
  return exercises.map(({ id, name }) => {
    const days = new Map<number, number>();
    for (const log of logs) {
      if (log.exerciseId !== id) continue;
      const day = startOfDay(log.timestamp);
      days.set(day, Math.max(days.get(day) ?? 0, log.weight));
    }
    return { id, name, sessions: [...days].map(([day, weight]) => ({ day, weight })) };
  });
}

export function computeStrengthTrend(lifts: LiftHistory[], windowStart?: number): StrengthTrend {
  const start = windowStart === undefined ? undefined : startOfDay(windowStart);
  const tracked: { id: string; name: string; baseline: number; comparisons: LiftHistory["sessions"] }[] = [];
  const recordDays: number[] = [];
  let withHistory = 0;

  for (const lift of lifts) {
    const sessions = [...lift.sessions].sort((a, b) => a.day - b.day);
    if (!sessions.length) continue;
    withHistory++;
    let best = 0;
    sessions.forEach((s, i) => {
      if (i > 0 && s.weight > best && (start === undefined || s.day >= start)) recordDays.push(s.day);
      best = Math.max(best, s.weight);
    });
    const baseline =
      start === undefined
        ? sessions[0]
        : (sessions.findLast((s) => s.day < start) ?? sessions.find((s) => s.day >= start));
    if (!baseline || baseline.weight <= 0) continue;
    const comparisons = sessions.filter((s) => s.day > baseline.day);
    if (comparisons.length)
      tracked.push({ id: lift.id, name: lift.name, baseline: baseline.weight, comparisons });
  }

  const days = [...new Set(tracked.flatMap((l) => l.comparisons.map((s) => s.day)))].sort((a, b) => a - b);
  const all = days.map((day) => {
    const changes = tracked.flatMap((lift) => {
      const current = lift.comparisons.findLast((s) => s.day <= day);
      if (!current) return [];
      const change = ((current.weight - lift.baseline) / lift.baseline) * 100;
      return [Math.min(Math.max(change, -100), 100)];
    });
    return {
      date: day,
      averageChange: changes.reduce((a, b) => a + b, 0) / changes.length,
      liftsUp: changes.filter((c) => c > 0.0001).length,
      liftsCompared: changes.length,
      recordsToDate: recordDays.filter((d) => d <= day).length,
    };
  });
  // Wait for a few lifts so one lift's swings don't pass for "your strength"
  const minimum = Math.min(3, tracked.length);
  const first = all.findIndex((p) => p.liftsCompared >= minimum);
  return {
    points: first < 0 ? [] : all.slice(first),
    personalRecords: recordDays.length,
    lifts: tracked
      .map((l) => {
        const current = l.comparisons[l.comparisons.length - 1].weight;
        return {
          id: l.id, name: l.name, startWeight: l.baseline, currentWeight: current,
          change: ((current - l.baseline) / l.baseline) * 100,
        };
      })
      .sort((a, b) => b.change - a.change),
    uncountedLifts: withHistory - tracked.length,
  };
}
