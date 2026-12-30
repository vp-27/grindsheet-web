import RollingNumber from "@/components/ui/rolling-number";
import Layout from "@/components/Layout";
import LogList from "@/components/log/LogList";
import TimeframePicker, { type Timeframe, windowStart } from "@/components/ui/timeframe";
import TrendChart, { type TrendDatum } from "@/components/ui/trend-chart";
import { useAppContext } from "@/context/useAppContext";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { liftHistories } from "@/lib/strength-trend";
import { formatValue, fromLbs } from "@/lib/weight";
import { categoryColor } from "@/utils/categoryColors";
import { format } from "date-fns";
import { useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";

export default function ExerciseDetail() {
  const { exercises, categories, exerciseLogs, loading } = useAppContext();
  const [params] = useSearchParams();
  const exercise = exercises.find((e) => e.id === params.get("exercise"));
  const unit = useWeightUnit();
  const [timeframe, setTimeframe] = useState<Timeframe | null>(null);
  const [scrub, setScrub] = useState<TrendDatum | null>(null);
  const [logging, setLogging] = useState(false);
  const [shown, setShown] = useState(8);

  const logs = useMemo(
    () => exerciseLogs.filter((l) => l.exerciseId === exercise?.id),
    [exerciseLogs, exercise?.id],
  );
  const sessions = useMemo(
    () =>
      exercise
        ? liftHistories(logs, [exercise])[0]
            .sessions.sort((a, b) => a.day - b.day)
            .map((s) => ({ date: s.day, value: fromLbs(s.weight, unit) }))
        : [],
    [logs, exercise, unit],
  );
  // start on the shortest range that actually shows a line
  const range =
    timeframe ??
    (["2W", "1M"] as const).find((t) => sessions.filter((s) => s.date >= windowStart(t)!).length >= 3) ??
    "ALL";
  const data = sessions.filter((s) => s.date >= (windowStart(range) ?? 0));

  if (!exercise)
    return loading || !exercises.length ? (
      <Layout title="Loading…">
        <p role="status" className="text-center text-muted-foreground py-16">Loading exercise…</p>
      </Layout>
    ) : (
      <Navigate to="/" replace />
    );

  const category = categories.find((c) => c.id === exercise.categoryId);
  const color = categoryColor(category?.name);
  const current = scrub ?? sessions.at(-1);
  const best = sessions.length ? Math.max(...sessions.map((s) => s.value)) : null;
  const change = data.length > 1 && data[0].value > 0 ? ((current!.value - data[0].value) / data[0].value) * 100 : null;
  // Epley estimate, only meaningful for logs with 1–12 reps
  const oneRepMax = Math.max(
    0,
    ...logs.map((l) => (l.reps && l.reps <= 12 ? l.weight * (1 + (l.reps > 1 ? l.reps / 30 : 0)) : 0)),
  );
  const stats = [
    ["Best", best === null ? "–" : formatValue(best), unit],
    oneRepMax
      ? ["Est. 1-rep max", formatValue(Math.round(fromLbs(oneRepMax, unit))), unit]
      : ["Sessions", String(sessions.length), ""],
  ];

  return (
    <Layout
      title={exercise.name}
      categoryColor={color}
      logSheet={{ exerciseId: exercise.id, open: logging, onOpenChange: setLogging }}
    >
      <div className="flex flex-col gap-3 pb-6">
        {current ? (
          <section aria-label="Weight over time" className="pt-1 pb-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-muted-foreground">
                  {[category?.name, format(current.date, "MMM d")].filter(Boolean).join(" · ")}
                </p>
                <p className="numeral text-5xl font-extrabold leading-tight">
                  <RollingNumber text={formatValue(current.value)} />
                  <span className="text-base text-muted-foreground ml-1">{unit}</span>
                </p>
                {change !== null && (
                  <p className={`numeral text-sm font-bold ${change < 0 ? "text-red-500" : "text-emerald-600 dark:text-emerald-400"}`}>
                    <RollingNumber text={`${change > 0 ? "+" : ""}${change.toFixed(1)}%`} /> in range
                  </p>
                )}
              </div>
              <TimeframePicker value={range} onChange={setTimeframe} />
            </div>
            {data.length ? (
              <TrendChart
                data={data}
                color={color}
                label={`${exercise.name} weight over time`}
                formatValue={formatValue}
                onScrub={setScrub}
              />
            ) : (
              <p className="text-sm text-muted-foreground py-8 text-center">No weights logged in this range.</p>
            )}
          </section>
        ) : (
          <p className="apple-card p-8 text-center text-muted-foreground">Log a weight to start tracking this lift.</p>
        )}

        <div className="grid grid-cols-2 divide-x divide-border/60">
          {stats.map(([label, value, suffix]) => (
            <div key={label} className="text-center py-1">
              <p className="text-xs font-bold text-muted-foreground">{label}</p>
              <p className="numeral text-3xl font-extrabold">
                {value}
                <span className="text-sm text-muted-foreground ml-1">{suffix}</span>
              </p>
            </div>
          ))}
        </div>

        <button type="button" onClick={() => setLogging(true)} className="ember w-full h-14 rounded-2xl text-lg">
          Log {exercise.name}
        </button>

        {!!logs.length && (
          <section className="space-y-1.5">
            <h2 className="px-1 text-lg font-extrabold">Recent history</h2>
            <LogList logs={logs.slice(0, shown)} title="date" />
            {logs.length > shown && (
              <button type="button" className="chip bg-muted/60" onClick={() => setShown(shown + 20)}>
                Show older
              </button>
            )}
          </section>
        )}
      </div>
    </Layout>
  );
}
