import CategoryChips from "@/components/ui/category-chips";
import { useAppContext } from "@/context/useAppContext";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { liftRecords } from "@/lib/records";
import { formatWeight } from "@/lib/weight";
import type { ExerciseLog, User } from "@/types";
import { categoryColor } from "@/utils/categoryColors";
import { Crown } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

/** Who holds each lift, and how far you are from taking it. */
export default function Records({ logs, users, myId }: { logs: ExerciseLog[]; users: User[]; myId?: string }) {
  const { exercises, categories } = useAppContext();
  const unit = useWeightUnit();
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [shown, setShown] = useState(8);

  const records = useMemo(
    () => liftRecords(logs, users, exercises, myId),
    [logs, users, exercises, myId],
  );
  const categoryOf = new Map(categories.map((c) => [c.id, c.name]));
  // yours to chase first (smallest gap), then the ones you hold, then lifts you haven't tried
  const rank = (r: (typeof records)[number]) =>
    r.mine === null ? Infinity : r.mine >= r.weight ? 1e6 : r.weight - r.mine;
  const rows = records
    .filter((r) => !categoryId || r.exercise.categoryId === categoryId)
    .sort((a, b) => rank(a) - rank(b));
  const held = records.filter((r) => r.mine !== null && r.mine >= r.weight).length;

  if (!records.length) return null;
  return (
    <section className="space-y-2" aria-label="Records">
      <h2 className="flex items-baseline justify-between px-1">
        <span className="text-lg font-extrabold">Records</span>
        <span className="text-xs font-bold text-muted-foreground">
          You hold {held} of {records.length}
        </span>
      </h2>
      <CategoryChips categories={categories} selected={categoryId} onSelect={setCategoryId} />
      <div key={categoryId ?? "all"} className="swap apple-card divide-y divide-border/60">
        {rows.slice(0, shown).map((r) => {
          const holding = r.mine !== null && r.mine >= r.weight;
          const holder = holding ? "You" : r.holders.map((u) => u.name).join(", ");
          return (
            <Link key={r.exercise.id} to={`/exercise-detail?exercise=${r.exercise.id}`} className="flex items-center gap-3 px-4 py-3">
              <span className="flex-1 min-w-0">
                <span className="block truncate font-bold" style={{ color: categoryColor(categoryOf.get(r.exercise.categoryId)) }}>
                  {r.exercise.name}
                </span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {holding && <Crown weight="fill" className="h-3 w-3 text-amber-500" aria-hidden />}
                  <span className="truncate">{holder}</span>
                  {!holding && r.mine !== null && (
                    <span className="shrink-0">· you’re {formatWeight(r.weight - r.mine, unit)} {unit} short</span>
                  )}
                </span>
              </span>
              <span className="numeral text-xl font-extrabold">
                {formatWeight(r.weight, unit)}
                <span className="text-xs font-semibold text-muted-foreground ml-1">{unit}</span>
              </span>
            </Link>
          );
        })}
        {!rows.length && <p className="p-6 text-center text-muted-foreground">No records in this category yet.</p>}
      </div>
      {rows.length > shown && (
        <button type="button" className="chip bg-muted/60" onClick={() => setShown(shown + 20)}>
          Show all {rows.length}
        </button>
      )}
    </section>
  );
}
