import EditLogDialog from "@/components/log/EditLogDialog";
import { useAppContext } from "@/context/useAppContext";
import { useToast } from "@/hooks/use-toast";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { formatWeight } from "@/lib/weight";
import type { ExerciseLog } from "@/types";
import { categoryColor } from "@/utils/categoryColors";
import { format } from "date-fns";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

/** A grouped card of logs. Tap a row to edit it. */
export default function LogList({
  logs,
  title,
}: {
  logs: ExerciseLog[];
  /** what leads each row: the exercise (history) or the date (one exercise) */
  title: "exercise" | "date";
}) {
  const { exercises, categories, deleteExerciseLog } = useAppContext();
  const { toast } = useToast();
  const unit = useWeightUnit();
  const [editing, setEditing] = useState<ExerciseLog | null>(null);

  const remove = async (id: string) => {
    if (!window.confirm("Delete this log? This can't be undone.")) return;
    try {
      await deleteExerciseLog(id);
      toast({ title: "Log deleted" });
    } catch (error) {
      toast({
        title: "Couldn't delete the log",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="apple-card divide-y divide-border/60">
      {logs.map((log) => {
        const exercise = exercises.find((e) => e.id === log.exerciseId);
        const category = categories.find((c) => c.id === exercise?.categoryId);
        const heading =
          title === "exercise"
            ? (exercise?.name ?? "Unknown exercise")
            : format(new Date(log.timestamp), "EEE, MMM d");
        const detail = [
          log.sets ? `${log.sets} sets` : null,
          log.reps ? `${log.reps} reps` : null,
          format(new Date(log.timestamp), "h:mm a"),
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <div key={log.id} className="flex items-center gap-1 pr-1">
            <button
              type="button"
              onClick={() => setEditing(log)}
              aria-label={`Edit ${heading}`}
              className="flex-1 min-w-0 flex items-center gap-3 pl-4 py-3 text-left"
            >
              <span
                className="w-1 self-stretch rounded-full"
                style={{ background: categoryColor(category?.name) }}
              />
              <span className="flex-1 min-w-0">
                <span className="block truncate font-semibold">{heading}</span>
                <span className="block text-xs text-muted-foreground">{detail}</span>
                {log.note && (
                  <span className="block text-sm text-muted-foreground mt-1 break-words">
                    {log.note}
                  </span>
                )}
              </span>
              <span className="numeral text-xl font-bold">
                {formatWeight(log.weight, unit)}
                <span className="text-xs font-semibold text-muted-foreground ml-1">{unit}</span>
              </span>
              <Pencil className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => void remove(log.id)}
              aria-label={`Delete ${heading}`}
              className="h-11 w-11 grid place-items-center rounded-full text-muted-foreground hover:text-red-500"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      })}
      <EditLogDialog log={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
