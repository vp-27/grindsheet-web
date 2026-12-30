import { useAppContext } from "@/context/useAppContext";
import { startOfDay } from "@/lib/strength-trend";
import { streakInfo } from "@/lib/streak";
import { categoryColor } from "@/utils/categoryColors";
import { format } from "date-fns";
import { Check, Flame } from "lucide-react";
import { Link } from "react-router-dom";

/** The last seven days, what's been covered, and what's waiting longest. */
export default function WeekCard() {
  const { exerciseLogs, exercises, categories } = useAppContext();
  const { streak, loggedToday, days } = streakInfo(exerciseLogs.map((l) => l.timestamp));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(startOfDay(new Date()));
    date.setDate(date.getDate() - 6 + i);
    return date;
  });
  const categoryOfExercise = new Map(exercises.map((e) => [e.id, e.categoryId]));
  const lastTrained = categories.map((category) => {
    const log = exerciseLogs.find((l) => categoryOfExercise.get(l.exerciseId) === category.id);
    const ago = log ? Math.round((startOfDay(new Date()) - startOfDay(log.timestamp)) / 86_400_000) : null;
    return { category, ago };
  });
  // only suggest something that has actually been trained before
  const due = lastTrained
    .filter((c) => c.ago !== null && c.ago >= 3)
    .sort((a, b) => b.ago! - a.ago!)[0];

  return (
    <section aria-label="This week" className="apple-card p-4 space-y-3">
      <Link to="/history" className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-bold">
          <Flame className={`h-5 w-5 ${loggedToday ? "text-primary fill-primary" : "text-muted-foreground"}`} aria-hidden />
          {streak}-day streak
        </span>
        <span className="text-xs font-semibold text-muted-foreground">
          {week.filter((d) => days.has(d.getTime())).length} of last 7 days
        </span>
      </Link>
      <div className="grid grid-cols-7 gap-1.5">
        {week.map((date, i) => {
          const trained = days.has(date.getTime());
          return (
            <div key={date.getTime()} className="flex flex-col items-center gap-1">
              <span className="text-[10px] font-bold text-muted-foreground">{format(date, "EEEEE")}</span>
              <span
                aria-label={`${format(date, "EEEE")}${trained ? ", trained" : ", rest"}`}
                className={`h-9 w-9 grid place-items-center rounded-full text-xs font-bold ${
                  trained ? "ember" : i === 6 ? "ring-2 ring-primary/60" : "bg-muted/60 text-muted-foreground"
                }`}
              >
                {trained ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden /> : date.getDate()}
              </span>
            </div>
          );
        })}
      </div>
      <div className="flex gap-1.5">
        {lastTrained.map(({ category, ago }) => (
          <div key={category.id} className="flex-1 min-w-0 text-center">
            <span
              className="block h-1.5 rounded-full"
              style={{
                background: categoryColor(category.name),
                opacity: ago !== null && ago < 7 ? 1 : 0.18,
              }}
            />
            <span className="block truncate pt-1 text-[10px] font-semibold text-muted-foreground">
              {category.name}
            </span>
          </div>
        ))}
      </div>
      {due && (
        <p className="text-sm text-muted-foreground">
          <span className="font-bold" style={{ color: categoryColor(due.category.name) }}>
            {due.category.name}
          </span>{" "}
          is due. Last trained {due.ago} days ago.
        </p>
      )}
    </section>
  );
}
