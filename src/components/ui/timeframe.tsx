import SlidingPill from "@/components/ui/sliding-pill";
export type Timeframe = "2W" | "1M" | "ALL";

export function windowStart(timeframe: Timeframe) {
  if (timeframe === "ALL") return undefined;
  const date = new Date();
  if (timeframe === "2W") date.setDate(date.getDate() - 14);
  else date.setMonth(date.getMonth() - 1);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

export default function TimeframePicker({
  value,
  onChange,
}: {
  value: Timeframe;
  onChange: (value: Timeframe) => void;
}) {
  return (
    <div role="group" aria-label="Time range" className="glass-control relative flex rounded-full p-0.5">
      <SlidingPill id="timeframe" className="sliding-pill--glass" />
      {(["2W", "1M", "ALL"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          className={`relative min-h-9 px-3 rounded-full text-xs font-bold transition-colors ${
            value === option ? "text-foreground" : "text-muted-foreground"
          }`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
