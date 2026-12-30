import HistoryCalendar from "@/components/history/HistoryCalendar";
import Layout from "@/components/Layout";
import LogList from "@/components/log/LogList";
import { useAppContext } from "@/context/useAppContext";
import { dayKind } from "@/lib/day-kind";
import { startOfDay } from "@/lib/strength-trend";
import { categoryColor } from "@/utils/categoryColors";
import { format, isToday, isYesterday } from "date-fns";
import { MagnifyingGlass as Search, X } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

const dayName = (day: number) =>
  isToday(day) ? "Today" : isYesterday(day) ? "Yesterday" : format(day, "EEEE, MMM d");

export default function History() {
  const { exerciseLogs, exercises, categories, loading, error } = useAppContext();
  const [query, setQuery] = useState("");
  const [day, setDay] = useState<number | null>(null);
  const [days, setDays] = useState(14);

  const categoryOf = useMemo(() => {
    const byId = new Map(categories.map((c) => [c.id, c.name]));
    return new Map(exercises.map((e) => [e.id, { name: e.name, category: byId.get(e.categoryId) ?? "" }]));
  }, [categories, exercises]);

  const dayColors = useMemo(() => {
    const result = new Map<number, string[]>();
    for (const log of exerciseLogs) {
      const key = startOfDay(log.timestamp);
      const colors = result.get(key) ?? [];
      const color = categoryColor(categoryOf.get(log.exerciseId)?.category);
      if (!colors.includes(color)) colors.push(color);
      result.set(key, colors);
    }
    return result;
  }, [exerciseLogs, categoryOf]);

  const groups = useMemo(() => {
    const search = query.trim().toLowerCase();
    const result = new Map<number, typeof exerciseLogs>();
    for (const log of exerciseLogs) {
      const info = categoryOf.get(log.exerciseId);
      const key = startOfDay(log.timestamp);
      if (day !== null && key !== day) continue;
      if (search && ![info?.name, info?.category, log.note].some((t) => t?.toLowerCase().includes(search))) continue;
      result.set(key, [...(result.get(key) ?? []), log]);
    }
    return [...result];
  }, [exerciseLogs, categoryOf, query, day]);

  return (
    <Layout title="History">
      <div className="flex flex-col gap-3 pb-6">
        {!!exerciseLogs.length && <HistoryCalendar dayColors={dayColors} selected={day} onSelect={setDay} />}
        <div className="glass-control rounded-full flex items-center gap-2 px-4">
          <Search className="h-4 w-4 text-muted-foreground" aria-hidden />
          <input
            aria-label="Search history"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Exercises, categories, notes"
            className="flex-1 min-w-0 h-11 bg-transparent text-base outline-none"
          />
        </div>
        {day !== null && (
          <button type="button" className="chip self-start bg-muted/60" onClick={() => setDay(null)}>
            Showing {dayName(day)} <X className="h-4 w-4" aria-hidden />
          </button>
        )}

        {loading && !exerciseLogs.length && (
          <p role="status" className="text-center text-muted-foreground">Loading your history…</p>
        )}
        {!loading && !error && !exerciseLogs.length && (
          <p className="apple-card p-8 text-center text-muted-foreground">Your workouts will show up here after the first log.</p>
        )}
        {!!exerciseLogs.length && !groups.length && (
          <p className="apple-card p-8 text-center text-muted-foreground">
            {day !== null && !query ? `Rest day. Nothing logged on ${dayName(day)}.` : "Nothing matches that search."}
          </p>
        )}

        <div key={day ?? "all"} className="swap flex flex-col gap-3">
        {groups.slice(0, days).map(([key, logs]) => {
          // most-trained category first
          const counts = new Map<string, number>();
          for (const log of logs) {
            const name = categoryOf.get(log.exerciseId)?.category;
            if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
          }
          const names = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([n]) => n);
          const kind = dayKind(names);
          const tints = names.slice(0, 4).map((n) => `${categoryColor(n)}59`);
          const count = new Set(logs.map((l) => l.exerciseId)).size;
          return (
            <section key={key} className="space-y-1.5 pt-2">
              <h2 className="flex items-center gap-2 px-1">
                <span className="font-extrabold">{dayName(key)}</span>
                <span className="text-xs text-muted-foreground">
                  {count} {count === 1 ? "exercise" : "exercises"}
                </span>
                {kind && (
                  <span
                    className="day-tag ml-auto"
                    style={{ "--tint": `linear-gradient(100deg, ${(tints.length > 1 ? tints : [tints[0], tints[0]]).join(", ")})` } as React.CSSProperties}
                  >
                    {kind}
                  </span>
                )}
              </h2>
              <LogList logs={logs} title="exercise" />
            </section>
          );
        })}
        </div>
        {groups.length > days && (
          <button type="button" className="chip self-center bg-muted/60" onClick={() => setDays(days + 14)}>
            Show older
          </button>
        )}
      </div>
    </Layout>
  );
}
