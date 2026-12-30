import SlidingPill from "@/components/ui/sliding-pill";

export default function Segmented<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <span className="font-semibold">{label}</span>
      <div role="group" aria-label={label} className="glass-control relative flex rounded-full p-0.5">
        <SlidingPill id={id} className="sliding-pill--glass" />
        {options.map(([option, title]) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className={`relative min-h-9 px-3 rounded-full text-sm font-bold transition-colors ${
              value === option ? "text-foreground" : "text-muted-foreground"
            }`}
          >
            {title}
          </button>
        ))}
      </div>
    </div>
  );
}
