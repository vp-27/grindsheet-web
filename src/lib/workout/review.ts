// Port of iOS ImportEntry.swift: one editable row per parsed line.
import { editableWeight, toLbs, type WeightUnit } from "@/lib/weight";
import type { Exercise } from "@/types";
import { confidenceFor, rankExercises, type Confidence } from "./matcher";
import type { ParsedWorkoutLine } from "./parser";

export interface ReviewEntry {
  line: ParsedWorkoutLine;
  exerciseId: string;
  confidence?: Confidence;
  isAmbiguous: boolean;
  weight: string;
  unit: WeightUnit;
  sets: string;
  reps: string;
  note: string;
  included: boolean;
}

export const weightInLbs = (entry: ReviewEntry) => {
  const value = Number(entry.weight);
  return Number.isFinite(value) && value > 0 ? toLbs(value, entry.unit) : null;
};
export const isSavable = (entry: ReviewEntry) =>
  !!entry.exerciseId && weightInLbs(entry) !== null;

export function makeEntries(
  lines: ParsedWorkoutLine[],
  exercises: Exercise[],
  defaultUnit: WeightUnit,
): ReviewEntry[] {
  return lines.map((line) => {
    const { matches, isAmbiguous } = rankExercises(line.exerciseText, exercises);
    const best = matches[0];
    const confidence = best ? confidenceFor(best.score) : undefined;
    // Weak guesses are left for the user to choose
    const adopted = confidence && confidence !== "low" ? best : undefined;
    const entry: ReviewEntry = {
      line,
      exerciseId: adopted?.exercise.id ?? "",
      confidence: adopted ? confidence : undefined,
      isAmbiguous,
      weight: line.weight === undefined ? "" : editableWeight(line.weight, "lbs"),
      unit: line.unit ?? defaultUnit,
      sets: line.sets?.toString() ?? "",
      reps: line.reps?.toString() ?? "",
      note: line.note ?? "",
      included: false,
    };
    entry.included = isSavable(entry) && confidence === "high" && !isAmbiguous;
    return entry;
  });
}

/** Differing sets can't be one sets x reps pair, so keep them in the note. */
export function storedNote(entry: ReviewEntry) {
  const untouched =
    entry.sets === (entry.line.sets?.toString() ?? "") &&
    entry.reps === (entry.line.reps?.toString() ?? "");
  return [untouched ? entry.line.setsDetail : undefined, entry.note.trim()]
    .filter(Boolean)
    .join(" · ");
}
