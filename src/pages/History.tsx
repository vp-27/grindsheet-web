import HistoryCalendar from "@/components/history/HistoryCalendar";
import HistoryTabs from "@/components/history/HistoryTabs";
import Layout from "@/components/Layout";
import LogList from "@/components/log/LogList";
import CategoryChips from "@/components/ui/category-chips";
import { useAppContext } from "@/context/useAppContext";
import { dayKind } from "@/lib/day-kind";
import { startOfDay } from "@/lib/strength-trend";
import { categoryColor } from "@/utils/categoryColors";
import { format, isToday, isYesterday } from "date-fns";
import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";

export default function History() {
  const { exerciseLogs, exercises, categories, loading, error } = useAppContext();
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [day, setDay] = useState<number | null>(null);
  const [days, setDays] = useState(14);

  const categoryOf = useMemo(() => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    return new Map(exercises.map((e) => [e.id, { name: e.name, category: byId.get(e.categoryId) }]));
  }, [categories, exercises]);

  const dayColors = useMemo(() => {
    const result = new Map<number, string[]>();
    for (const log of exerciseLogs) {
      const key = startOfDay(log.timestamp);
      const colors = result.get(key) ?? [];
      const color = categoryColor(categoryOf.get(log.exerciseId)?.category?.name);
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
      if (categoryId && info?.category?.id !== categoryId) continue;
      if (search && ![info?.name, info?.category?.name, log.note].some((t) => t?.toLowerCase().includes(search)))
        continue;
      result.set(key, [...(result.get(key) ?? []), log]);
    }
    return [...result];
  }, [exerciseLogs, categoryOf, query, categoryId, day]);

  return (
    <Layout title="History">
      <div className="flex flex-col gap-3 pb-6">
        <HistoryTabs />
        {!!exerciseLogs.length && (
          <HistoryCalendar dayColors={dayColors} selected={day} onSelect={setDay} />
        )}
        <div className="glass flex items-center gap-2 px-4">
          <Search className="h-4 w-4 text-muted-foreground" aria-hidden />
          <input
            aria-label="Search history"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Exercises, categories, notes"
            className="flex-1 min-w-0 h-11 bg-transparent text-base outline-none"
          />
        </div>
        <CategoryChips categories={categories} selected={categoryId} onSelect={setCategoryId} />
        {day !== null && (
          <button type="button" className="chip self-start bg-muted/60" onClick={() => setDay(null)}>
            Showing {format(day, "MMM d")} <X className="h-4 w-4" aria-hidden />
          </button>
        )}

        {loading && !exerciseLogs.length && (
          <p role="status" className="text-center text-muted-foreground">Loading your history…</p>
        )}
        {!loading && !error && !exerciseLogs.length && (
          <p className="apple-card p-8 text-center text-muted-foreground">
            Your workouts will show up here after the first log.
          </p>
        )}
        {!!exerciseLogs.length && !groups.length && (
          <p className="apple-card p-8 text-center text-muted-foreground">No logs match those filters.</p>
        )}

        {groups.slice(0, days).map(([key, logs]) => {
          const names = logs.flatMap((l) => categoryOf.get(l.exerciseId)?.category?.name ?? []);
          const kind = dayKind(names);
          return (
            <section key={key} className="space-y-1.5 pt-2">
              <h2 className="flex items-baseline justify-between px-1">
                <span className="text-lg font-extrabold">
                  {isToday(key) ? "Today" : isYesterday(key) ? "Yesterday" : format(key, "EEEE, MMM d")}
                </span>
                <span className="text-xs font-bold text-muted-foreground">
                  {[kind, `${logs.length} ${logs.length === 1 ? "log" : "logs"}`].filter(Boolean).join(" · ")}
                </span>
              </h2>
              <LogList logs={logs} title="exercise" />
            </section>
          );
        })}
        {groups.length > days && (
          <button type="button" className="chip self-center bg-muted/60" onClick={() => setDays(days + 14)}>
            Show older
          </button>
        )}
      </div>
    </Layout>
  );
}
