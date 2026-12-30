import SlidingPill from "@/components/ui/sliding-pill";
import { startOfDay } from "@/lib/strength-trend";
import { addMonths, format, getDay, getDaysInMonth, startOfMonth } from "date-fns";
import { CaretLeft as ChevronLeft, CaretRight as ChevronRight } from "@phosphor-icons/react";
import { useRef, useState } from "react";

/** Month grid set straight into the page; a dot per category trained. */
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
  const swipeFrom = useRef<number | null>(null);
  const today = startOfDay(new Date());
  const isCurrentMonth = month >= startOfMonth(new Date());
  const [slide, setSlide] = useState("");
  const go = (by: number) => {
    if (by > 0 && isCurrentMonth) return;
    setSlide(by > 0 ? "from-right" : "from-left");
    setMonth(addMonths(month, by));
  };
  const days = Array.from({ length: getDaysInMonth(month) }, (_, i) =>
    new Date(month.getFullYear(), month.getMonth(), i + 1),
  );
  const arrow = "h-10 w-10 grid place-items-center rounded-full glass-control disabled:opacity-30";

  return (
    <section
      aria-label="Calendar"
      className="touch-pan-y"
      onPointerDown={(e) => (swipeFrom.current = e.clientX)}
      onPointerUp={(e) => {
        const moved = swipeFrom.current === null ? 0 : e.clientX - swipeFrom.current;
        if (Math.abs(moved) > 60) go(moved > 0 ? -1 : 1);
        swipeFrom.current = null;
      }}
    >
      <div className="flex items-center justify-between pb-2">
        <button type="button" className={arrow} aria-label="Previous month" onClick={() => go(-1)}>
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h2 key={month.getTime()} className={`text-lg font-extrabold ${slide}`}>{format(month, "MMMM yyyy")}</h2>
        <button type="button" className={arrow} aria-label="Next month" disabled={isCurrentMonth} onClick={() => go(1)}>
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-xs font-bold text-muted-foreground mb-1">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div key={month.getTime()} className={`relative grid grid-cols-7 gap-y-1 ${slide}`}>
        <SlidingPill id="calendar" className="sliding-pill--primary !rounded-2xl" />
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
              disabled={time > today}
              aria-pressed={isSelected}
              aria-label={`${format(date, "MMMM d")}${colors ? ", has workouts" : ""}`}
              onClick={() => onSelect(isSelected ? null : time)}
              className={`relative h-11 flex flex-col items-center justify-center rounded-2xl text-sm transition-colors ${
                isSelected ? "text-white font-bold" : colors ? "font-bold" : "text-muted-foreground/60"
              } ${time === today && !isSelected ? "ring-1 ring-primary" : ""}`}
            >
              {date.getDate()}
              <span className="flex gap-0.5 h-1.5">
                {colors?.slice(0, 4).map((color) => (
                  <span key={color} className="h-1.5 w-1.5 rounded-full" style={{ background: isSelected ? "#fff" : color }} />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
