import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAppContext } from "@/context/useAppContext";
import { calculateTrainingLoad, LOAD_LEVELS } from "@/lib/training-load";
import { format } from "date-fns";
import { Gauge } from "lucide-react";
import { useMemo } from "react";

export default function TrainingLoadButton() {
  const { exerciseLogs } = useAppContext();
  const load = useMemo(() => calculateTrainingLoad(exerciseLogs), [exerciseLogs]);
  if (!exerciseLogs.length) return null;
  const current = Math.round(load.current);
  const scale = Math.max(load.current, load.usual, 1);
  const peak = Math.max(...load.history.map((d) => d.load), 1);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="glass !rounded-full flex items-center gap-1.5 h-11 px-4 font-extrabold numeral"
          style={{ color: load.level.color }}
          aria-label={`Training load ${current}, ${load.level.title}`}
        >
          <Gauge className="h-6 w-6" />
          {current}
        </button>
      </DialogTrigger>
      <DialogContent className="app-dialog">
        <DialogTitle>Training load</DialogTitle>
        <DialogDescription>
          {load.level.title} · {load.trend} · last 7 days
        </DialogDescription>
        <div>
          <p
            className="text-5xl font-bold tabular-nums"
            style={{ color: load.level.color }}
          >
            {current}
          </p>
          <p className="font-semibold mt-2">{load.advice[0]}</p>
          <p className="text-sm text-muted-foreground">{load.advice[1]}</p>
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">This week vs. usual</h3>
          {(
            [
              ["This week", load.current, load.level.color],
              ["Usual week", load.usual, "#8e8e93"],
            ] as const
          ).map(([title, value, color]) => (
            <div key={title} className="flex items-center gap-2 text-xs">
              <span className="w-20">{title}</span>
              <span className="flex-1 h-2 rounded-full bg-muted">
                <span
                  className="block h-2 rounded-full"
                  style={{ width: `${(value / scale) * 100}%`, background: color }}
                />
              </span>
              <span className="w-8 text-right tabular-nums">
                {Math.round(value)}
              </span>
            </div>
          ))}
        </div>
        <div>
          <h3 className="text-sm font-semibold mb-2">Last 14 days</h3>
          <div className="flex items-end gap-1 h-20">
            {load.history.map((day) => (
              <span
                key={day.date}
                title={`${format(day.date, "MMM d")}: ${Math.round(day.load)}`}
                className="flex-1 rounded-t bg-primary/70"
                style={{ height: `${Math.max((day.load / peak) * 100, 2)}%` }}
              />
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Estimated from logged volume (weight × sets × reps, assuming 3 sets or
          10 reps when missing), days trained and exercise variety. The web app
          can’t read Apple Health, so cardio and watch workouts aren’t included
          and the score can differ from the iPhone app.{" "}
          {LOAD_LEVELS.map((l) => `${l.title} ${l.range}`).join(" · ")}
        </p>
      </DialogContent>
    </Dialog>
  );
}
