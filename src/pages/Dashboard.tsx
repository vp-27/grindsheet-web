import ExerciseRow, { type LiftSummary } from "@/components/home/ExerciseRow";
import StrengthCard from "@/components/home/StrengthCard";
import StreakButton from "@/components/home/StreakButton";
import TrainingLoadButton from "@/components/insights/TrainingLoadButton";
import Layout from "@/components/Layout";
import CategoryChips from "@/components/ui/category-chips";
import { useAppContext } from "@/context/useAppContext";
import { categoryColor } from "@/utils/categoryColors";
import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";

export default function Dashboard() {
  const { categories, exercises, exerciseLogs, loading, error } = useAppContext();
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [query, setQuery] = useState<string | null>(null);
  const category = categories.find((c) => c.id === categoryId);
  const color = category ? categoryColor(category.name) : "#ff6b35";

  const lifts = useMemo(() => {
    const nameOfCategory = new Map(categories.map((c) => [c.id, c.name]));
    return exercises
      .flatMap((exercise): (LiftSummary & { categoryId: string; category: string })[] => {
        // logs arrive newest first
        const logs = exerciseLogs.filter((l) => l.exerciseId === exercise.id);
        if (!logs.length) return [];
        const name = nameOfCategory.get(exercise.categoryId) ?? "";
        return [
          {
            id: exercise.id,
            name: exercise.name,
            categoryId: exercise.categoryId,
            category: name,
            color: categoryColor(name),
            weights: logs.map((l) => l.weight).reverse(),
            lastAt: logs[0].timestamp,
          },
        ];
      })
      .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  }, [categories, exercises, exerciseLogs]);

  const inView = useMemo(
    () => (categoryId ? exercises.filter((e) => e.categoryId === categoryId) : exercises),
    [exercises, categoryId],
  );
  const search = query?.trim().toLowerCase();
  const rows = lifts.filter((lift) =>
    search
      ? lift.name.toLowerCase().includes(search) || lift.category.toLowerCase().includes(search)
      : !categoryId || lift.categoryId === categoryId,
  );

  return (
    <Layout
      title={category?.name ?? "Strength"}
      categoryColor={category ? color : null}
      headerActions={
        <div className="flex items-center gap-2">
          <TrainingLoadButton />
          <StreakButton />
        </div>
      }
    >
      <div className="flex flex-col gap-3 pb-6">
        {loading && !exerciseLogs.length ? (
          <div role="status" aria-label="Loading progress" className="space-y-3">
            {[18, 11, 24].map((h) => (
              <div key={h} className="apple-card animate-pulse" style={{ height: `${h}rem` }} />
            ))}
          </div>
        ) : !exerciseLogs.length ? (
          !error && (
            <div className="apple-card p-8 text-center">
              <p className="text-xl font-extrabold">Your first set starts the line.</p>
              <p className="text-muted-foreground mt-2">
                Tap the orange + and type something like “bench 135x8”.
              </p>
            </div>
          )
        ) : (
          <>
            {query === null && (
              <StrengthCard logs={exerciseLogs} exercises={inView} color={color} />
            )}

            <div className="sticky-filter">
              {query === null ? (
                <>
                  <div className="min-w-0 flex-1">
                    <CategoryChips categories={categories} selected={categoryId} onSelect={setCategoryId} />
                  </div>
                  <button type="button" aria-label="Search exercises" className="chip glass !rounded-full shrink-0" onClick={() => setQuery("")}>
                    <Search className="h-4 w-4" aria-hidden />
                  </button>
                </>
              ) : (
                <>
                  <input
                    autoFocus
                    aria-label="Search exercises"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search exercises"
                    className="glass flex-1 min-w-0 h-11 px-4 text-base outline-none"
                  />
                  <button type="button" aria-label="Close search" className="chip shrink-0" onClick={() => setQuery(null)}>
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </>
              )}
            </div>

            <div className="apple-card divide-y divide-border/60">
              {rows.map((lift) => (
                <ExerciseRow key={lift.id} lift={lift} />
              ))}
              {!rows.length && (
                <p className="p-6 text-center text-muted-foreground">
                  {search ? `No logged exercises match “${query}”.` : "Nothing logged in this category yet."}
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
