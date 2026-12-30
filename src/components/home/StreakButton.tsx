import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppContext } from "@/context/useAppContext";
import { startOfDay } from "@/lib/strength-trend";
import { streakInfo } from "@/lib/streak";
import { categoryColor } from "@/utils/categoryColors";
import { format } from "date-fns";
import { CalendarBlank as CalendarDays, Check, Fire as Flame } from "@phosphor-icons/react";
import { useNavigate } from "react-router-dom";

/** The flame in the corner; tap for the week, like iOS. */
export default function StreakButton() {
  const { exerciseLogs, exercises, categories } = useAppContext();
  const navigate = useNavigate();
  const { streak, loggedToday, days } = streakInfo(exerciseLogs.map((l) => l.timestamp));
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(startOfDay(new Date()));
    date.setDate(date.getDate() - 6 + i);
    return date;
  });
  const categoryOfExercise = new Map(exercises.map((e) => [e.id, e.categoryId]));
  // only suggest something that has been trained before and not for a few days
  const due = categories
    .flatMap((category) => {
      const log = exerciseLogs.find((l) => categoryOfExercise.get(l.exerciseId) === category.id);
      if (!log) return [];
      const ago = Math.round((startOfDay(new Date()) - startOfDay(log.timestamp)) / 86_400_000);
      return ago >= 3 ? [{ category, ago }] : [];
    })
    .sort((a, b) => b.ago - a.ago)[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${streak} day streak. ${loggedToday ? "Trained today" : "No workout today"}`}
        className="header-pill numeral"
      >
        <Flame weight="fill" className={`h-5 w-5 ${loggedToday ? "text-primary" : "text-muted-foreground"}`} aria-hidden />
        {streak}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 rounded-3xl p-4 space-y-3">
        <p className="flex items-baseline justify-between font-bold">
          {streak}-day streak
          <span className="text-xs font-semibold text-muted-foreground">
            {week.filter((d) => days.has(d.getTime())).length} of last 7 days
          </span>
        </p>
        <div className="grid grid-cols-7 gap-1">
          {week.map((date, i) => {
            const trained = days.has(date.getTime());
            return (
              <div key={date.getTime()} className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-bold text-muted-foreground">{format(date, "EEEEE")}</span>
                <span
                  aria-label={`${format(date, "EEEE")}${trained ? ", trained" : ", rest"}`}
                  className={`h-8 w-8 grid place-items-center rounded-full text-xs font-bold ${
                    trained ? "ember" : i === 6 ? "ring-2 ring-primary/60" : "bg-muted/60 text-muted-foreground"
                  }`}
                >
                  {trained ? <Check className="h-4 w-4" weight="bold" aria-hidden /> : date.getDate()}
                </span>
              </div>
            );
          })}
        </div>
        {due && (
          <p className="text-sm text-muted-foreground">
            <span className="font-bold" style={{ color: categoryColor(due.category.name) }}>
              {due.category.name}
            </span>{" "}
            is due. Last trained {due.ago} days ago.
          </p>
        )}
        <DropdownMenuItem onSelect={() => navigate("/history")} className="rounded-xl justify-center gap-2 bg-muted/60 h-10 font-semibold">
          <CalendarDays className="h-4 w-4" aria-hidden /> See calendar in History
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
