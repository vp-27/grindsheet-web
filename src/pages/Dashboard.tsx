import ExerciseRow, { type LiftSummary } from "@/components/home/ExerciseRow";
import FilterBar from "@/components/home/FilterBar";
import StrengthCard from "@/components/home/StrengthCard";
import StreakButton from "@/components/home/StreakButton";
import TrainingLoadButton from "@/components/insights/TrainingLoadButton";
import Layout from "@/components/Layout";
import { useAppContext } from "@/context/useAppContext";
import { categoryColor } from "@/utils/categoryColors";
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
            {/* folds away while searching */}
            <div className="fold" data-folded={query !== null} {...(query !== null ? { inert: "" } : {})}>
              <div>
                <StrengthCard logs={exerciseLogs} exercises={inView} color={color} />
              </div>
            </div>

            <FilterBar
              categories={categories}
              categoryId={categoryId}
              onCategory={setCategoryId}
              query={query}
              onQuery={setQuery}
            />

            <div key={categoryId ?? "all"} className="swap apple-card divide-y divide-border/60">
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
