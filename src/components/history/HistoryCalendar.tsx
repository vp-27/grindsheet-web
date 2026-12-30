import { startOfDay } from "@/lib/strength-trend";
import { addMonths, format, getDay, getDaysInMonth, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

/** Month grid with a dot per category trained; tapping a day filters history. */
export default function HistoryCalendar({
  dayColors,
  selected,
  onSelect,
}: {
  dayColors: Map<number, string[]>;
  selected: number | null;
  onSelect: (day: number | null) => void;
}) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const today = startOfDay(new Date());
  const isCurrentMonth = month >= startOfMonth(new Date());
  const days = Array.from({ length: getDaysInMonth(month) }, (_, i) =>
    new Date(month.getFullYear(), month.getMonth(), i + 1),
  );

  return (
    <div className="apple-card p-4 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          className="h-10 w-10 grid place-items-center rounded-full"
          aria-label="Previous month"
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h2 className="font-semibold">{format(month, "MMMM yyyy")}</h2>
        <button
          type="button"
          className="h-10 w-10 grid place-items-center rounded-full disabled:opacity-30"
          aria-label="Next month"
          disabled={isCurrentMonth}
          onClick={() => setMonth(addMonths(month, 1))}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-muted-foreground mb-1">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {Array.from({ length: getDay(month) }, (_, i) => (
          <span key={`pad-${i}`} />
        ))}
        {days.map((date) => {
          const time = date.getTime();
          const colors = dayColors.get(time);
          const isSelected = selected === time;
          return (
            <button
              key={time}
              type="button"
              disabled={!colors}
              aria-pressed={isSelected}
              aria-label={`${format(date, "MMMM d")}${colors ? ", has workouts" : ""}`}
              onClick={() => onSelect(isSelected ? null : time)}
              className={`h-10 flex flex-col items-center justify-center rounded-xl text-sm ${
                isSelected
                  ? "bg-primary text-primary-foreground"
                  : colors
                    ? "font-semibold bg-muted/50"
                    : "text-muted-foreground/60"
              } ${time === today && !isSelected ? "ring-1 ring-primary" : ""}`}
            >
              {date.getDate()}
              <span className="flex gap-0.5 h-1.5">
                {colors?.slice(0, 3).map((color) => (
                  <span
                    key={color}
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: color }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
