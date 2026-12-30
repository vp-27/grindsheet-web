import { useWeightUnit } from "@/hooks/useWeightUnit";
import { formatWeight } from "@/lib/weight";
import type { TournamentParticipant } from "@/types";
import { BADGE_DEFINITIONS, NEW_EXERCISE_BONUS, POINTS_CONFIG } from "@/utils/tournamentUtils";

export function pointGroups(participant: TournamentParticipant) {
  const p = participant.pointsBreakdown;
  const sum = (...values: (number | undefined)[]) => Math.max(0, values.reduce<number>((t, v) => t + (v || 0), 0));
  return {
    performance: sum(p.prPoints, p.improvementPoints, p.competitivePoints),
    volume: sum(p.consistencyPoints, p.participationPoints, p.exercisePoints, p.varietyPoints),
    bonuses: sum(p.bonusPoints),
  };
}

type Line = { key: string; title: string; detail?: string; points: number; rule: string };
export type RuleSection = "performance" | "volume" | "bonuses";

const gain = (percent: number) => Math.min(Math.floor(percent * 2), 50);

/** Where every point came from. Tapping a line opens the matching rule. */
export default function Breakdown({
  participant,
  onRule,
}: {
  participant: TournamentParticipant;
  onRule: (section: RuleSection, rule?: string) => void;
}) {
  const unit = useWeightUnit();
  const totals = pointGroups(participant);
  const p = participant.pointsBreakdown;
  const stats = participant.exerciseStats;
  const weight = (lbs: number) => formatWeight(lbs, unit);
  const improvement = (percent: number) => `+${percent.toFixed(1)}% × 2 pts, up to 50`;

  const performance: Line[] = [
    ...participant.prDetails.map((pr, i) => ({
      key: `pr${i}`,
      title: `${pr.exerciseName} PR`,
      detail: pr.previousBest > 0 ? `${weight(pr.previousBest)} → ${weight(pr.weight)} ${unit}` : `${weight(pr.weight)} ${unit} (first time)`,
      points: POINTS_CONFIG.PR_ACHIEVEMENT.points,
      rule: "Personal Records",
    })),
    ...[...participant.prDetails.filter((pr) => pr.improvementPercent > 0), ...(participant.improvementDetails ?? [])].map(
      (pr, i) => ({
        key: `gain${i}`,
        title: `${pr.exerciseName} gain`,
        detail: improvement(pr.improvementPercent),
        points: gain(pr.improvementPercent),
        rule: "Improvement Bonus",
      }),
    ),
    ...(participant.competitiveDetails ?? []).map((c, i) => ({
      key: `beat${i}`,
      title: `Beat ${c.targetUser || "a friend"}`,
      detail: `${c.exerciseName} (${c.type})`,
      points: c.points,
      rule: "Beat Friends",
    })),
  ];
  const volume: Line[] = [
    {
      key: "daily",
      title: "Daily workouts",
      detail: `${participant.workoutDays.length} days logged`,
      points: p.participationPoints + (p.varietyPoints || 0),
      rule: "Daily Workout",
    },
    { key: "consistency", title: "Consistency bonus", detail: "5+ workout days", points: p.consistencyPoints, rule: "Consistency Bonus" },
    { key: "volume", title: "Exercise volume", detail: `${stats?.totalExercises || 0} exercises`, points: p.exercisePoints || 0, rule: "Exercise Points" },
  ];
  const fresh = stats?.newExerciseBonusPoints || 0;
  const bonuses: Line[] = [
    {
      key: "new",
      title: "New exercise bonus",
      detail: `${Math.floor(fresh / NEW_EXERCISE_BONUS.points)} new exercises`,
      points: fresh,
      rule: "New Exercise Bonus",
    },
    ...participant.badges.map((badge) => ({
      key: badge.id,
      title: BADGE_DEFINITIONS[badge.type].name,
      points: badge.points,
      rule: "",
    })),
  ];

  const sections = [
    ["performance", "Performance", performance, totals.performance],
    ["volume", "Volume & consistency", volume, totals.volume],
    ["bonuses", "Achievements", bonuses, totals.bonuses],
  ] as const;

  return (
    <div className="px-4 pb-4 space-y-3">
      {sections.map(([id, title, lines, total]) =>
        total > 0 ? (
          <div key={id}>
            <p className="flex justify-between text-xs font-bold text-muted-foreground pb-1">
              <span>{title}</span>
              <span className="numeral">{total} pts</span>
            </p>
            {lines
              .filter((line) => line.points > 0)
              .map((line) => (
                <button
                  key={line.key}
                  type="button"
                  onClick={() => onRule(id, line.rule || undefined)}
                  className="w-full flex items-center justify-between gap-3 py-1.5 text-left border-t border-border/50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{line.title}</span>
                    {line.detail && <span className="block text-xs text-muted-foreground">{line.detail}</span>}
                  </span>
                  <span className="numeral text-sm font-bold text-emerald-600 dark:text-emerald-400">+{line.points}</span>
                </button>
              ))}
          </div>
        ) : null,
      )}
      <p className="text-xs text-muted-foreground">
        {participant.prDetails.length} PRs · {stats?.totalExercises || 0} exercises · {participant.workoutDays.length}/7 days ·{" "}
        {participant.badges.length} badges
      </p>
    </div>
  );
}
