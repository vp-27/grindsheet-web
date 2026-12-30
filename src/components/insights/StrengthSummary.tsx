import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import type { LiftChange, StrengthTrend } from "@/lib/strength-trend";
import { formatWeight } from "@/lib/weight";
import { ChevronRight } from "lucide-react";
import { useState } from "react";

export const signedPercent = (value: number) =>
  `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;

/** Headline "am I getting stronger?" figure with the lifts behind it. */
export default function StrengthSummary({ trend }: { trend: StrengthTrend }) {
  const [open, setOpen] = useState(false);
  const unit = useWeightUnit();
  const latest = trend.points.at(-1);
  if (!latest)
    return (
      <p className="text-sm text-muted-foreground">
        Log a few sessions of the same lifts to see your strength trend.
      </p>
    );

  const groups: [string, LiftChange[]][] = [
    ["Up", trend.lifts.filter((l) => l.change > 0)],
    ["Holding", trend.lifts.filter((l) => l.change === 0)],
    ["Down", trend.lifts.filter((l) => l.change < 0)],
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-left"
        aria-label={`Strength ${signedPercent(latest.averageChange)}. Show which lifts`}
      >
        <span
          className={`block text-2xl font-bold tabular-nums ${
            latest.averageChange >= 0
              ? "text-teal-700 dark:text-teal-400"
              : "text-red-500"
          }`}
        >
          {signedPercent(latest.averageChange)}
        </span>
        <span className="flex items-center text-xs text-muted-foreground">
          Strength · {latest.liftsUp} of {latest.liftsCompared} lifts up ·{" "}
          {trend.personalRecords} {trend.personalRecords === 1 ? "PR" : "PRs"}
          <ChevronRight className="h-3 w-3" />
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="app-dialog">
          <DialogTitle>Strength by lift</DialogTitle>
          <DialogDescription>
            Each lift’s heaviest weight against where it stood when the range
            began, averaged equally. One lift counts for at most ±100%.
          </DialogDescription>
          {groups.map(
            ([title, lifts]) =>
              lifts.length > 0 && (
                <section key={title}>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-1">
                    {title} · {lifts.length}
                  </h3>
                  {lifts.map((lift) => (
                    <div
                      key={lift.id}
                      className="flex justify-between gap-3 py-1.5 border-b border-border/40 last:border-0"
                    >
                      <div className="min-w-0">
                        <p className="truncate">{lift.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatWeight(lift.startWeight, unit)} →{" "}
                          {formatWeight(lift.currentWeight, unit)} {unit}
                        </p>
                      </div>
                      <span className="tabular-nums font-medium">
                        {signedPercent(lift.change)}
                      </span>
                    </div>
                  ))}
                </section>
              ),
          )}
          {trend.uncountedLifts > 0 && (
            <p className="text-xs text-muted-foreground">
              Not counted yet: {trend.uncountedLifts} logged once or not trained
              in this range.
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
