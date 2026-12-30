// Port of iOS WorkoutExerciseHistory.swift: which exercises to suggest next.
import type { ExerciseLog } from "@/types";

const WORKOUT_GAP = 2 * 60 * 60 * 1000;
const RECENT = 14 * 24 * 60 * 60 * 1000;

export function recommendExercises(logs: ExerciseLog[], exerciseIds: string[], now = Date.now()) {
  const byExercise = new Map<string, number[]>();
  const byTime = new Map<number, Set<string>>();
  for (const log of logs) {
    const time = new Date(log.timestamp).getTime();
    byExercise.set(log.exerciseId, [...(byExercise.get(log.exerciseId) ?? []), time]);
    byTime.set(time, (byTime.get(time) ?? new Set()).add(log.exerciseId));
  }
  const mostLogged = [...byExercise]
    .sort(([ai, a], [bi, b]) => b.length - a.length || Math.max(...b) - Math.max(...a) || ai.localeCompare(bi))
    .map(([id]) => id);

  const counts = new Map<string, Map<string, number>>();
  let seen = new Set<string>();
  let previous: string | undefined;
  let previousTime: number | undefined;
  for (const [time, ids] of [...byTime].sort((a, b) => a[0] - b[0])) {
    if (previousTime !== undefined && time - previousTime > WORKOUT_GAP) {
      seen = new Set();
      previous = undefined;
    }
    // Batch imports share a timestamp, so their order is unknown
    const id = ids.size === 1 ? [...ids][0] : undefined;
    if (previous && id && previous !== id && !seen.has(`${previous}>${id}`)) {
      seen.add(`${previous}>${id}`);
      const next = counts.get(previous) ?? new Map<string, number>();
      counts.set(previous, next.set(id, (next.get(id) ?? 0) + 1));
    }
    previous = id;
    previousTime = time;
  }

  const available = new Set(exerciseIds);
  const result: string[] = [];
  const take = (id?: string) => {
    if (id && available.delete(id)) result.push(id);
  };
  if (previous && previousTime !== undefined && now - previousTime >= 0 && now - previousTime <= WORKOUT_GAP) {
    const rank = (id: string) => mostLogged.indexOf(id);
    take(
      [...(counts.get(previous) ?? [])]
        .filter(([, n]) => n >= 2)
        .sort((a, b) => b[1] - a[1] || rank(a[0]) - rank(b[0]))
        .find(([id]) => available.has(id))?.[0],
    );
  }
  take(mostLogged.find((id) => available.has(id)));
  let recent: string | undefined;
  let best = 0;
  for (const id of mostLogged) {
    if (!available.has(id)) continue;
    const count = byExercise.get(id)!.filter((t) => t <= now && t >= now - RECENT).length;
    if (count > best) [recent, best] = [id, count];
  }
  take(recent);
  for (const id of [...mostLogged, ...exerciseIds]) {
    if (result.length >= 4) break;
    take(id);
  }
  return result;
}
