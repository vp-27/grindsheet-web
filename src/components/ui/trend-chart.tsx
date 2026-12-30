import { format } from "date-fns";
import { useId } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface TrendDatum {
  date: number;
  value: number;
}

/** One line, one question. Scrubbing reports the point so the headline can show it. */
export default function TrendChart({
  data,
  color,
  label,
  formatValue,
  onScrub,
}: {
  data: TrendDatum[];
  color: string;
  label: string;
  formatValue: (value: number) => string;
  onScrub: (point: TrendDatum | null) => void;
}) {
  const id = useId();
  // a single session still deserves a visible line
  const points =
    data.length === 1 ? [{ ...data[0], date: data[0].date - 86_400_000 }, data[0]] : data;
  return (
    <div>
    <div role="img" aria-label={label} className="h-44 -mx-1 touch-pan-y">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={points}
          margin={{ top: 8, right: 4, bottom: 0, left: 4 }}
          onMouseMove={(state) =>
            onScrub(state?.activePayload?.[0]?.payload ?? null)
          }
          onMouseLeave={() => onScrub(null)}
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" type="number" scale="time" domain={["dataMin", "dataMax"]} hide />
          <YAxis hide domain={["dataMin", "dataMax"]} padding={{ top: 8, bottom: 8 }} />
          <Tooltip
            content={() => null}
            cursor={{ stroke: "hsl(var(--muted-foreground))", strokeDasharray: "3 3" }}
          />
          <Area
            type="monotone"
            dataKey="value"
            name={formatValue(0)}
            stroke={color}
            strokeWidth={3}
            fill={`url(#${id})`}
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "hsl(var(--background))" }}
            animationDuration={600}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
      {/* first and last dates sit flush with the line's ends */}
      <div className="flex justify-between text-[11px] text-muted-foreground" aria-hidden>
        <span>{format(points[0].date, "MMM d")}</span>
        <span>{format(points[points.length - 1].date, "MMM d")}</span>
      </div>
    </div>
  );
}
