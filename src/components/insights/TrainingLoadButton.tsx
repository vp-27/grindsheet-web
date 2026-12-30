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
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import RollingNumber from "@/components/ui/rolling-number";

export default function TrainingLoadButton() {
  const { exerciseLogs } = useAppContext();
  const load = useMemo(() => calculateTrainingLoad(exerciseLogs), [exerciseLogs]);
  const [scrubbed, setScrubbed] = useState<number | null>(null);
  if (!exerciseLogs.length) return null;
  const current = Math.round(load.current);
  const TrendIcon = { Increasing: ArrowUpRight, Steady: ArrowRight, Decreasing: ArrowDownRight }[load.trend];
  const day = scrubbed === null ? null : load.history[scrubbed];
  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const index = Math.floor(((e.clientX - box.left) / box.width) * load.history.length);
    setScrubbed(Math.min(load.history.length - 1, Math.max(0, index)));
  };
  const scale = Math.max(load.current, load.usual, 1);
  const peak = Math.max(...load.history.map((d) => d.load), 1);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="header-pill numeral"
          style={{ color: load.level.color }}
          aria-label={`Training load ${current}, ${load.level.title}`}
        >
          <TrendIcon className="h-4 w-4" aria-hidden />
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
            <RollingNumber text={String(day ? Math.round(day.load) : current)} />
          </p>
          <p className="text-xs font-bold text-muted-foreground">
            {day ? `Load for ${format(day.date, "EEEE, MMM d")}` : "Last 7 days"}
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
          <div
            className="flex items-end gap-1 h-20 touch-none"
            onPointerDown={scrub}
            onPointerMove={scrub}
            onPointerUp={() => setScrubbed(null)}
            onPointerLeave={() => setScrubbed(null)}
          >
            {load.history.map((day, i) => (
              <span
                key={day.date}
                title={`${format(day.date, "MMM d")}: ${Math.round(day.load)}`}
                className={`flex-1 rounded-t transition-colors ${scrubbed === null || scrubbed === i ? "bg-primary/80" : "bg-primary/30"}`}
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
