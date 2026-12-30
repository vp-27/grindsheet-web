import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Whole numbers within the database's limits, or null when blank/invalid. */
export const parseCount = (text: string, max: number) => {
  const value = Number(text);
  return Number.isInteger(value) && value >= 1 && value <= max ? value : null;
};
export const MAX_SETS = 99;
export const MAX_REPS = 999;

export default function SetsRepsFields({
  idPrefix,
  sets,
  reps,
  onSets,
  onReps,
  setsPlaceholder,
  repsPlaceholder,
}: {
  idPrefix: string;
  sets: string;
  reps: string;
  onSets: (value: string) => void;
  onReps: (value: string) => void;
  setsPlaceholder?: string;
  repsPlaceholder?: string;
}) {
  const fields = [
    ["sets", "Sets", sets, onSets, 2, setsPlaceholder],
    ["reps", "Reps", reps, onReps, 3, repsPlaceholder],
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-3">
      {fields.map(([key, label, value, onChange, digits, hint]) => (
        <div key={key} className="space-y-2">
          <Label htmlFor={`${idPrefix}-${key}`}>{label}</Label>
          <Input
            id={`${idPrefix}-${key}`}
            inputMode="numeric"
            value={value}
            placeholder={hint || "Optional"}
            maxLength={digits}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
            className="rounded-xl h-11"
          />
        </div>
      ))}
    </div>
  );
}
