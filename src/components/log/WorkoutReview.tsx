import { useAppContext } from "@/context/useAppContext";
import { categoryColor } from "@/utils/categoryColors";
import { Input } from "@/components/ui/input";
import type { NewLog } from "@/context/AppContext";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { parseWorkout } from "@/lib/workout/parser";
import {
  isSavable,
  makeEntries,
  storedNote,
  weightInLbs,
  type ReviewEntry,
} from "@/lib/workout/review";
import type { Exercise } from "@/types";
import { useEffect, useState } from "react";
import { MAX_REPS, MAX_SETS, parseCount } from "./SetsRepsFields";

const status = (entry: ReviewEntry) => {
  if (!entry.exerciseId) return "No match, choose an exercise";
  if (weightInLbs(entry) === null) return "Add a weight";
  if (entry.isAmbiguous) return "Could be more than one, check the match";
  if (entry.confidence === "medium") return "Check the match";
  return null;
};

/** Review what was read from the text before anything is saved. */
export default function WorkoutReview({
  text,
  exercises,
  onSave,
}: {
  text: string;
  exercises: Exercise[];
  onSave: (logs: NewLog[]) => Promise<void>;
}) {
  const unit = useWeightUnit();
  const { categories } = useAppContext();
  const colorOf = (id: string) => {
    const categoryId = exercises.find((e) => e.id === id)?.categoryId;
    const name = categories.find((c) => c.id === categoryId)?.name;
    return name ? categoryColor(name) : undefined;
  };
  const [entries, setEntries] = useState<ReviewEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Keep edits to lines whose text hasn't changed
  useEffect(() => {
    setEntries((previous) => {
      const kept = [...previous];
      return makeEntries(parseWorkout(text), exercises, unit).map((next) => {
        const i = kept.findIndex((e) => e.line.rawLine === next.line.rawLine);
        return i < 0 ? next : kept.splice(i, 1)[0];
      });
    });
  }, [text, exercises, unit]);

  const selected = entries.filter((e) => e.included && isSavable(e));
  const update = (index: number, patch: Partial<ReviewEntry>) =>
    setEntries((all) =>
      all.map((entry, i) => {
        if (i !== index) return entry;
        const next = { ...entry, ...patch };
        // choosing or completing a row selects it
        if (!("included" in patch) && !isSavable(entry) && isSavable(next))
          next.included = true;
        return next;
      }),
    );

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await onSave(
        selected.map((e) => ({
          exerciseId: e.exerciseId,
          weight: weightInLbs(e)!,
          note: storedNote(e),
          sets: parseCount(e.sets, MAX_SETS),
          reps: parseCount(e.reps, MAX_REPS),
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      {entries.map((entry, i) => (
        <div
          key={`${i}-${entry.line.rawLine}`}
          className="apple-card p-3 space-y-2"
        >
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 accent-orange-500"
              checked={entry.included && isSavable(entry)}
              disabled={!isSavable(entry)}
              onChange={(e) => update(i, { included: e.target.checked })}
            />
            <span className="text-muted-foreground">“{entry.line.rawLine}”</span>
          </label>
          <select
            aria-label="Exercise"
            value={entry.exerciseId}
            onChange={(e) =>
              update(i, {
                exerciseId: e.target.value,
                confidence: undefined,
                isAmbiguous: false,
              })
            }
            className="w-full h-11 rounded-lg border border-border bg-card px-2 font-bold"
            style={{ color: colorOf(entry.exerciseId) }}
          >
            <option value="">Choose an exercise</option>
            {exercises.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
            {(
              [
                ["weight", entry.unit],
                ["sets", "sets"],
                ["reps", "reps"],
              ] as const
            ).map(([field, label]) => (
              <label key={field}>
                {label}
                <Input
                  inputMode={field === "weight" ? "decimal" : "numeric"}
                  value={entry[field]}
                  onChange={(e) => update(i, { [field]: e.target.value })}
                  className="rounded-lg text-foreground"
                />
              </label>
            ))}
          </div>
          <Input
            aria-label="Note"
            placeholder="Note"
            value={entry.note}
            onChange={(e) => update(i, { note: e.target.value })}
            className="rounded-lg"
          />
          {status(entry) && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              {status(entry)}
            </p>
          )}
        </div>
      ))}
      {error && (
        <p role="alert" className="text-sm text-red-500">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={() => void save()}
        disabled={saving || !selected.length}
        className="ember w-full h-14 rounded-2xl text-lg"
      >
        {saving ? "Saving…" : `Log ${selected.length}`}
      </button>
    </div>
  );
}
