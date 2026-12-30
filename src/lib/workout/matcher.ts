// Port of iOS ExerciseMatcher.swift.
import type { Exercise } from "@/types";

export type Confidence = "high" | "medium" | "low";
export const confidenceFor = (score: number): Confidence =>
  score >= 0.85 ? "high" : score >= 0.6 ? "medium" : "low";

const ALIASES: Record<string, string[]> = {
  bb: ["barbell"], db: ["dumbbell"], dbs: ["dumbbell"], kb: ["kettlebell"],
  ohp: ["overhead", "press"], rdl: ["romanian", "deadlift"], dl: ["deadlift"],
  bp: ["bench", "press"], sq: ["squat"], mil: ["military"],
  pullup: ["pull", "up"], pullups: ["pull", "up"], chinup: ["chin", "up"],
  chinups: ["chin", "up"], pushup: ["push", "up"], pushups: ["push", "up"],
  situp: ["sit", "up"], situps: ["sit", "up"], pulldown: ["pull", "down"],
  pulldowns: ["pull", "down"], pushdown: ["push", "down"], tri: ["tricep"],
  bi: ["bicep"], incl: ["incline"], decl: ["decline"],
  skullcrusher: ["skull", "crusher"], skullcrushers: ["skull", "crusher"],
  dips: ["dip"],
  benchpress: ["bench", "press"], deadlifts: ["deadlift"], lats: ["lat"], delts: ["delt"], quads: ["quad"], abs: ["ab"],
};
const STOP = new Set(["the", "a", "an", "of", "with", "and", "on"]);

export const tokens = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean)
    .flatMap((w) => (Object.hasOwn(ALIASES, w) ? ALIASES[w] : [w]))
    .filter((w) => !STOP.has(w))
    .map((w) => (w.length > 2 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));

function editDistance(a: string, b: string) {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const current = [i + 1];
    for (let j = 0; j < b.length; j++)
      current.push(Math.min(previous[j + 1] + 1, current[j] + 1, previous[j] + (a[i] === b[j] ? 0 : 1)));
    previous = current;
  }
  return previous[b.length];
}

function score(query: string[], candidate: string[]) {
  const q = new Set(query);
  const c = new Set(candidate);
  if (!q.size || !c.size) return 0;
  const shared = [...q].filter((w) => c.has(w)).length;
  if (shared === q.size && q.size === c.size) return 1;
  const jaccard = shared / (q.size + c.size - shared);
  const a = query.join(" ");
  const b = candidate.join(" ");
  const spelling = 1 - editDistance(a, b) / Math.max(a.length, b.length, 1);
  let value = Math.max(jaccard, spelling * 0.95);
  if (shared === q.size || shared === c.size) value = Math.max(value, 0.7 + 0.25 * jaccard);
  return Math.min(value, 0.99);
}

export function rankExercises(query: string, exercises: Exercise[], limit = 4) {
  const q = tokens(query);
  const matches = q.length
    ? exercises
        .map((exercise) => ({ exercise, score: score(q, tokens(exercise.name)) }))
        .filter((m) => m.score > 0.3)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
    : [];
  const isAmbiguous =
    matches.length > 1 && matches[0].score < 1 && matches[0].score - matches[1].score < 0.03;
  return { matches, isAmbiguous };
}

/** Case, accents, spacing and dashes don't make a different exercise. */
export const nameKey = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[\s\p{Pd}]+/u)
    .filter(Boolean)
    .join(" ");
