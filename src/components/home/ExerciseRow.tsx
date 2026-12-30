import { Trophy } from "@phosphor-icons/react";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { formatWeight } from "@/lib/weight";
import { Link } from "react-router-dom";

export interface LiftSummary {
  id: string;
  name: string;
  color: string;
  /** stored pounds, oldest first */
  weights: number[];
  lastAt: string;
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  if (values.length < 2) return <span className="w-16" />;
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values
    .map((v, i) => `${(i / (values.length - 1)) * 64},${26 - ((v - min) / range) * 22}`)
    .join(" ");
  return (
    <svg width="64" height="28" viewBox="0 0 64 28" aria-hidden className="shrink-0 overflow-visible">
      <polygon points={`0,28 ${points} 64,28`} fill={color} opacity="0.14" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ExerciseRow({ lift }: { lift: LiftSummary }) {
  const unit = useWeightUnit();
  const current = lift.weights.at(-1)!;
  const previous = lift.weights.at(-2);
  const change = previous ? ((current - previous) / previous) * 100 : 0;
  const isRecord = lift.weights.length > 1 && lift.weights.slice(0, -1).every((w) => w < current);
  return (
    <Link to={`/exercise-detail?exercise=${lift.id}`} className="flex items-center gap-3 px-4 py-3.5">
      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-bold" style={{ color: lift.color }}>
            {lift.name}
          </span>
          {isRecord && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-extrabold text-muted-foreground">
              <Trophy className="h-3 w-3" weight="fill" aria-hidden />
              PR
            </span>
          )}
        </span>
        <span className="numeral text-2xl font-extrabold">{formatWeight(current, unit)}</span>
        <span className="text-xs font-semibold text-muted-foreground ml-1">{unit}</span>
      </span>
      <Sparkline values={lift.weights.slice(-6)} color={lift.color} />
      <span className="w-14 text-right">
        <span
          className={`block numeral text-xs font-bold ${
            change > 0 ? "text-emerald-600 dark:text-emerald-400" : change < 0 ? "text-red-500" : "text-muted-foreground"
          }`}
        >
          {change > 0 ? "▲" : change < 0 ? "▼" : ""} {Math.abs(change).toFixed(0)}%
        </span>
      </span>
    </Link>
  );
}
