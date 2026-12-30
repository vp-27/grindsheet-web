import RollingNumber from "@/components/ui/rolling-number";
import { signedPercent } from "@/components/insights/signed-percent";
import StrengthBreakdown from "@/components/insights/StrengthBreakdown";
import TimeframePicker, { type Timeframe, windowStart } from "@/components/ui/timeframe";
import TrendChart, { type TrendDatum } from "@/components/ui/trend-chart";
import { computeStrengthTrend, liftHistories } from "@/lib/strength-trend";
import type { Exercise, ExerciseLog } from "@/types";
import { format } from "date-fns";
import { CaretRight as ChevronRight, Trophy, TrendUp as TrendingUp } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

const RANGE = { "2W": "Past 2 weeks", "1M": "Past month", ALL: "All time" };

/** "Am I getting stronger?", for everything or one category. */
export default function StrengthCard({
  logs,
  exercises,
  color,
}: {
  logs: ExerciseLog[];
  exercises: Exercise[];
  color: string;
}) {
  const [chosen, setTimeframe] = useState<Timeframe | null>(null);
  const [scrub, setScrub] = useState<TrendDatum | null>(null);
  const [open, setOpen] = useState(false);
  const lifts = useMemo(() => liftHistories(logs, exercises), [logs, exercises]);
  // after a break a short range is flat or empty, so open on one that says something
  const timeframe =
    chosen ??
    (computeStrengthTrend(lifts, windowStart("1M")).points.length >= 3 ? "1M" : "ALL");
  const trend = useMemo(
    () => computeStrengthTrend(lifts, windowStart(timeframe)),
    [lifts, timeframe],
  );
  const data = useMemo(
    () => trend.points.map((p) => ({ date: p.date, value: p.averageChange })),
    [trend],
  );
  const latest = trend.points.at(-1);
  const point = trend.points.find((p) => p.date === scrub?.date) ?? latest;

  return (
    <section aria-label="Strength trend" className="pt-1 pb-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-muted-foreground">
            {scrub && point ? format(point.date, "MMM d") : RANGE[timeframe]}
          </p>
          <p
            className={`numeral text-5xl font-extrabold leading-tight ${
              !point ? "text-muted-foreground" : point.averageChange < 0 ? "text-red-500" : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {point ? <RollingNumber text={signedPercent(point.averageChange)} /> : "–"}
          </p>
        </div>
        <TimeframePicker value={timeframe} onChange={setTimeframe} />
      </div>
      {point ? (
        <>
          <TrendChart
            data={data}
            color={color}
            label={`Average change in logged weight across lifts: ${signedPercent(point.averageChange)}`}
            formatValue={signedPercent}
            onScrub={setScrub}
          />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="w-full flex items-center gap-4 pt-2 text-sm font-semibold"
          >
            <span className="flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-emerald-500" aria-hidden />
              <span><RollingNumber text={String(point.liftsUp)} /> of {point.liftsCompared} lifts up</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Trophy weight="fill" className="h-4 w-4 text-amber-500" aria-hidden />
              <span>
                <RollingNumber text={String(point.recordsToDate)} /> {point.recordsToDate === 1 ? "PR" : "PRs"}
                {scrub ? " so far" : ""}
              </span>
            </span>
            <span className="ml-auto flex items-center text-muted-foreground">
              Lifts <ChevronRight className="h-4 w-4" aria-hidden />
            </span>
          </button>
        </>
      ) : (
        <p className="text-sm text-muted-foreground py-6">
          Log a few sessions of the same lifts to see how your strength is trending.
        </p>
      )}
      <StrengthBreakdown trend={trend} open={open} onOpenChange={setOpen} />
    </section>
  );
}
