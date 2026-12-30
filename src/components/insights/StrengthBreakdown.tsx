import { useAppContext } from "@/context/useAppContext";
import { categoryColor } from "@/utils/categoryColors";
import { signedPercent } from "@/components/insights/signed-percent";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import type { LiftChange, StrengthTrend } from "@/lib/strength-trend";
import { formatWeight } from "@/lib/weight";

export default function StrengthBreakdown({
  trend,
  open,
  onOpenChange,
}: {
  trend: StrengthTrend;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const unit = useWeightUnit();
  const { exercises, categories } = useAppContext();
  const colorOf = (exerciseId: string) => {
    const categoryId = exercises.find((e) => e.id === exerciseId)?.categoryId;
    return categoryColor(categories.find((c) => c.id === categoryId)?.name);
  };
  const groups: [string, LiftChange[]][] = [
    ["Up", trend.lifts.filter((l) => l.change > 0)],
    ["Holding", trend.lifts.filter((l) => l.change === 0)],
    ["Down", trend.lifts.filter((l) => l.change < 0)],
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
                      <p className="truncate font-bold" style={{ color: colorOf(lift.id) }}>
                          {lift.name}
                        </p>
                      <p className="text-xs text-muted-foreground">
                        {formatWeight(lift.startWeight, unit)} →{" "}
                        {formatWeight(lift.currentWeight, unit)} {unit}
                      </p>
                    </div>
                    <span
                      className={`numeral font-bold ${lift.change > 0 ? "text-emerald-600 dark:text-emerald-400" : lift.change < 0 ? "text-red-500" : "text-muted-foreground"}`}
                    >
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
  );
}
