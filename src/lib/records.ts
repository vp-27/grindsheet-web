import type { Exercise, ExerciseLog, User } from "@/types";

export interface LiftRecord {
  exercise: Exercise;
  weight: number;
  holders: User[];
  mine: number | null;
}

/** The heaviest weight anyone has logged for each lift, and where you stand. */
export function liftRecords(logs: ExerciseLog[], users: User[], exercises: Exercise[], myId?: string) {
  return exercises.flatMap((exercise): LiftRecord[] => {
    const best = new Map<string, number>();
    for (const log of logs)
      if (log.exerciseId === exercise.id)
        best.set(log.userId, Math.max(best.get(log.userId) ?? 0, log.weight));
    const holders = users.filter((u) => best.has(u.id));
    if (!holders.length) return [];
    const weight = Math.max(...holders.map((u) => best.get(u.id)!));
    return [
      {
        exercise,
        weight,
        holders: holders.filter((u) => best.get(u.id) === weight),
        mine: myId ? (best.get(myId) ?? null) : null,
      },
    ];
  });
}
