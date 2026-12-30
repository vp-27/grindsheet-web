import EditLogDialog from "@/components/log/EditLogDialog";
import { useAppContext } from "@/context/useAppContext";
import { useDeleteLog } from "@/hooks/useDeleteLog";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { formatWeight } from "@/lib/weight";
import type { ExerciseLog } from "@/types";
import { categoryColor } from "@/utils/categoryColors";
import { format } from "date-fns";
import { Trash as Trash2 } from "@phosphor-icons/react";
import { useState } from "react";

/** iOS-style log rows: tap to edit, swipe left to delete. */
export default function LogList({
  logs,
  title,
}: {
  logs: ExerciseLog[];
  /** what leads each row: the exercise (history) or the date (one exercise) */
  title: "exercise" | "date";
}) {
  const { exercises, categories } = useAppContext();
  const remove = useDeleteLog();
  const unit = useWeightUnit();
  const [editing, setEditing] = useState<ExerciseLog | null>(null);

  return (
    <div className="apple-card divide-y divide-border/60">
      {logs.map((log) => {
        const exercise = exercises.find((e) => e.id === log.exerciseId);
        const category = categories.find((c) => c.id === exercise?.categoryId);
        const heading =
          title === "exercise" ? (exercise?.name ?? "Unknown exercise") : format(new Date(log.timestamp), "EEE, MMM d");
        const setsReps = [log.sets ? `${log.sets} sets` : null, log.reps ? `${log.reps} reps` : null]
          .filter(Boolean)
          .join(" · ");
        return (
          <div key={log.id} className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide">
            <button
              type="button"
              onClick={() => setEditing(log)}
              aria-label={`Edit ${heading}`}
              className="w-full shrink-0 snap-start px-4 py-3 text-left space-y-1"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-bold" style={{ color: categoryColor(category?.name) }}>
                  {heading}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{format(new Date(log.timestamp), "h:mm a")}</span>
              </span>
              <span className="flex items-baseline gap-1">
                <span className="numeral text-3xl font-extrabold">{formatWeight(log.weight, unit)}</span>
                <span className="text-xs font-semibold text-muted-foreground">{unit}</span>
                {setsReps && <span className="numeral text-sm font-semibold text-muted-foreground ml-2">{setsReps}</span>}
              </span>
              {log.note && (
                <span className="block rounded-lg bg-muted/60 px-3 py-2 text-sm text-muted-foreground break-words">
                  {log.note}
                </span>
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => void remove(log.id)}
              aria-label={`Delete ${heading}`}
              className="w-20 shrink-0 snap-end grid place-items-center bg-red-500 text-white"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          </div>
        );
      })}
      <EditLogDialog log={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
