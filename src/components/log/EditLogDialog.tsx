import { useLast } from "@/hooks/useLast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAppContext } from "@/context/useAppContext";
import { useToast } from "@/hooks/use-toast";
import { useDeleteLog } from "@/hooks/useDeleteLog";
import { categoryColor } from "@/utils/categoryColors";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { editableWeight, toLbs } from "@/lib/weight";
import type { ExerciseLog } from "@/types";
import { format } from "date-fns";
import { CaretRight as ChevronRight } from "@phosphor-icons/react";
import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import SetsRepsFields, { MAX_REPS, MAX_SETS, parseCount } from "./SetsRepsFields";

function EditForm({ log, onClose }: { log: ExerciseLog; onClose: () => void }) {
  const { updateExerciseLog, exercises, categories } = useAppContext();
  const remove = useDeleteLog();
  const onExercisePage = useLocation().pathname === "/exercise-detail";
  const exercise = exercises.find((e) => e.id === log.exerciseId);
  const category = categories.find((c) => c.id === exercise?.categoryId);
  const { toast } = useToast();
  const unit = useWeightUnit();
  const initialWeight = editableWeight(log.weight, unit);
  const [weight, setWeight] = useState(initialWeight);
  const [sets, setSets] = useState(log.sets ? String(log.sets) : "");
  const [reps, setReps] = useState(log.reps ? String(log.reps) : "");
  const [note, setNote] = useState(log.note || "");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(weight);
    if (!weight || !Number.isFinite(value) || value < 0) {
      toast({
        title: "Invalid weight",
        description: "Enter a weight (0 for bodyweight exercises).",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      await updateExerciseLog({
        ...log,
        // an untouched field keeps the stored pounds, so kg doesn't drift
        weight: weight === initialWeight ? log.weight : toLbs(value, unit),
        sets: parseCount(sets, MAX_SETS),
        reps: parseCount(reps, MAX_REPS),
        note,
      });
      toast({ title: "Log updated" });
      onClose();
    } catch (error) {
      toast({
        title: "Couldn't update the log",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save}>
      <div className="enhanced-dialog-header">
        <DialogTitle className="enhanced-dialog-title" style={{ color: categoryColor(category?.name) }}>
          {exercise?.name ?? "Edit log"}
        </DialogTitle>
        <DialogDescription className="enhanced-dialog-description">
          {format(new Date(log.timestamp), "EEEE, MMMM d, yyyy 'at' h:mm a")}
        </DialogDescription>
        {exercise && !onExercisePage && (
          <Link
            to={`/exercise-detail?exercise=${exercise.id}`}
            className="inline-flex items-center gap-1 min-h-9 text-sm font-semibold text-primary"
          >
            See progress <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
      </div>
      <div className="enhanced-form-group">
        <label htmlFor="edit-weight" className="enhanced-label">
          Weight ({unit})
        </label>
        <Input
          id="edit-weight"
          inputMode="decimal"
          value={weight}
          onChange={(e) =>
            /^\d*\.?\d*$/.test(e.target.value) && setWeight(e.target.value)
          }
          className="rounded-xl h-11"
          required
        />
      </div>
      <div className="enhanced-form-group">
        <SetsRepsFields
          idPrefix="edit"
          sets={sets}
          reps={reps}
          onSets={setSets}
          onReps={setReps}
        />
      </div>
      <div className="enhanced-form-group">
        <label htmlFor="edit-note" className="enhanced-label">
          Note (optional)
        </label>
        <textarea
          id="edit-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note about this workout..."
          rows={3}
          className="enhanced-textarea"
        />
      </div>
      <div className="enhanced-dialog-footer">
        <button
          type="button"
          onClick={onClose}
          className="enhanced-button-secondary"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="enhanced-button-primary ember"
          disabled={saving}
        >
          {saving ? "Updating..." : "Update Log"}
        </button>
        <button
          type="button"
          className="min-h-11 text-sm font-semibold text-red-500"
          onClick={() => void remove(log.id).then((gone) => gone && onClose())}
        >
          Delete log
        </button>
      </div>
    </form>
  );
}

export default function EditLogDialog({
  log,
  onClose,
}: {
  log: ExerciseLog | null;
  onClose: () => void;
}) {
  const shown = useLast(log);
  return (
    <Dialog open={!!log} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="enhanced-dialog-content">
        {shown && <EditForm key={shown.id} log={shown} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
