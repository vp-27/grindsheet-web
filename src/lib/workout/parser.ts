// Port of iOS WorkoutTextParser.swift and SmartLogInput.swift.
import type { WeightUnit } from "@/lib/weight";
import { workoutLines } from "./language";

export interface ParsedWorkoutLine {
  rawLine: string;
  exerciseText: string;
  weight?: number;
  unit?: WeightUnit;
  sets?: number;
  reps?: number;
  setsDetail?: string;
  note?: string;
}

export function parseLine(raw: string): ParsedWorkoutLine | null {
  let line = raw.trim().replace(/^\s*(?:[-•*–—]+|\d+[.)])\s+/, "");
  if (!line) return null;

  let note: string | undefined;
  const remark = line.match(/\(([^)]*)\)/);
  if (remark) {
    note = remark[1].trim() || undefined;
    line = line.replace(remark[0], "").trim();
  }

  // Split the name from the numbers at the first digit not glued to a letter
  const digit = line.search(/(?<![A-Za-z0-9])\d/);
  let exerciseText = digit < 0 ? line : line.slice(0, digit);
  let rest = digit < 0 ? "" : line.slice(digit);
  exerciseText = exerciseText.replace(/^[\s:\-–—@xX×,+]+|[\s:\-–—@xX×,+]+$/g, "");
  if (!exerciseText)
    exerciseText = rest
      .replace(/[\d.]+|\b(?:lbs?|pounds?|kgs?|kilograms?|kilos?|sets?|reps?|of|for|at)\b|[x×@*,]/gi, " ")
      .split(/\s+/)
      .filter(Boolean)
      .join(" ");

  const parsed: ParsedWorkoutLine = { rawLine: raw.trim(), exerciseText, note };
  if (!rest) return parsed;

  const unitMatch = rest.match(/\d\s*(lbs?|pounds?|kgs?|kilograms?|kilos?)\b/i);
  if (unitMatch) parsed.unit = unitMatch[1].toLowerCase().startsWith("k") ? "kg" : "lbs";
  rest = rest.replace(/(?<![a-z])(?:lbs?|pounds?|kgs?|kilograms?|kilos?)\b/gi, " ");

  let sets: number | undefined;
  let reps: number | undefined;
  const setsOf = /(\d+)\s*sets?\s*(?:of|x|×)?\s*(\d+)/i;
  const repsOnly = /(\d+)\s*reps?\b/i;
  let m = rest.match(setsOf);
  if (m) {
    sets = Number(m[1]);
    reps = Number(m[2]);
    rest = rest.replace(new RegExp(setsOf, "gi"), " ");
  } else if ((m = rest.match(repsOnly))) {
    reps = Number(m[1]);
    rest = rest.replace(new RegExp(repsOnly, "gi"), " ");
  }

  // "315x5x3" or "3x5x315": the heavier end is the weight, the middle is reps
  const triple = /(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/;
  const t = rest.match(triple);
  let tripleWeight: number | undefined;
  if (t) {
    const [a, b, c] = [Number(t[1]), Number(t[2]), Number(t[3])];
    tripleWeight = Math.max(a, c);
    parsed.reps = Math.trunc(b);
    parsed.sets = Math.trunc(a >= c ? c : a);
    rest = rest.replace(new RegExp(triple, "g"), " ");
  }

  const pair = /(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/g;
  const pairs = [...rest.matchAll(pair)].map((p) => [Number(p[1]), Number(p[2])]);
  const loose = [...rest.replace(pair, " ").matchAll(/\d+(?:\.\d+)?/g)].map((n) => Number(n[0]));

  if (tripleWeight !== undefined) parsed.weight = tripleWeight;
  else if (pairs.length && loose.length) {
    // "3x5 @ 225": the pair is sets x reps
    parsed.weight = loose[0];
    parsed.sets = Math.trunc(pairs[0][0]);
    parsed.reps = Math.trunc(pairs[0][1]);
  } else if (pairs.length === 1) {
    parsed.weight = pairs[0][0];
    parsed.reps = Math.trunc(pairs[0][1]);
  } else if (pairs.length > 1) {
    const top = pairs.reduce((best, p) => (p[0] > best[0] ? p : best));
    parsed.weight = top[0];
    parsed.reps = Math.trunc(top[1]);
    parsed.sets = pairs.length;
    parsed.setsDetail = pairs.map(([w, r]) => `${w}×${r}`).join(", ");
  } else if (loose.length) {
    parsed.weight = loose[0];
    if (reps === undefined && loose.length >= 2) reps = Math.trunc(loose[1]);
  }

  if (sets !== undefined) parsed.sets = sets;
  if (reps !== undefined) parsed.reps = reps;
  if (parsed.weight !== undefined && (parsed.weight <= 0 || parsed.weight > 2000))
    parsed.weight = undefined;
  return parsed;
}

export const parseWorkout = (text: string) =>
  workoutLines(text).flatMap((line) => parseLine(line) ?? []);

/** Plain words search the exercise list; anything with a weight is a workout. */
export function classifyInput(text: string): "empty" | "search" | "workout" {
  const trimmed = text.trim();
  if (!trimmed) return "empty";
  if (trimmed.split(/\r?\n/).filter((l) => l.trim()).length > 1) return "workout";
  return parseWorkout(trimmed).some((l) => l.weight !== undefined && l.exerciseText.trim())
    ? "workout"
    : "search";
}
