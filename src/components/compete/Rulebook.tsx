import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { BADGE_DEFINITIONS, COMPETITIVE_BONUS_CONFIG, POINTS_CONFIG } from "@/utils/tournamentUtils";
import { useEffect, useRef } from "react";

const SECTIONS = [
  {
    id: "performance",
    title: "Performance",
    rules: [
      { name: "Personal Records", points: POINTS_CONFIG.PR_ACHIEVEMENT.points, description: "Set a new personal best for any exercise" },
      { name: "Improvement Bonus", points: `${POINTS_CONFIG.IMPROVEMENT_PERCENT.points}x`, description: "Extra points per 1% improvement (max 50pts) - awarded for ANY progress, even if not a PR" },
      { name: "Beat Friends", points: COMPETITIVE_BONUS_CONFIG.TAKEOVER.points, description: "Surpass another user's best weight" },
      { name: "Close Victory", points: COMPETITIVE_BONUS_CONFIG.CLOSE_WIN.points, description: "Win by less than 5% margin" },
    ],
  },
  {
    id: "volume",
    title: "Volume",
    rules: [
      { name: "Daily Workout", points: POINTS_CONFIG.DAILY_WORKOUT_BASE.points, description: "Complete 2+ exercises in a day" },
      { name: "Exercise Points", points: POINTS_CONFIG.EXERCISE_COMPLETED.points, description: "Points per exercise completed" },
      { name: "Exercise Variety", points: POINTS_CONFIG.EXERCISE_VARIETY_BONUS.points, description: "Bonus per exercise beyond 2nd in a day" },
      { name: "Consistency Bonus", points: POINTS_CONFIG.CONSISTENCY_BONUS.points, description: "5+ workout days in the week" },
      { name: "Weekend Warrior", points: POINTS_CONFIG.WEEKEND_BONUS.points, description: "Extra points for weekend workouts" },
    ],
  },
  {
    id: "bonuses",
    title: "Bonuses",
    rules: [
      { name: "Category Master", points: POINTS_CONFIG.CATEGORY_COMPLETION.points, description: "Work all muscle groups in a week" },
      { name: "Core Focus", points: POINTS_CONFIG.CORE_FOCUS_BONUS.points, description: "Bonus per core exercise completed" },
      { name: "First Time PR", points: COMPETITIVE_BONUS_CONFIG.FIRST_TIME_PR.points, description: "First log for any exercise" },
      { name: "New Exercise Bonus", points: 25, description: "25pts for each new unique exercise per category (up to 5 per category per user, lifetime)" },
    ],
  },
];

const TIPS = [
  ["Stay Consistent", "Log workouts daily to earn consistency bonuses and daily workout points."],
  ["Beat Your Records", "Focus on gradual improvements to earn performance points and improvement bonuses."],
  ["Mix It Up", "Try different exercise categories to maximize variety bonuses and earn special badges."],
];

export default function TournamentRulebook({
  isOpen,
  onClose,
  initialSection,
  highlightItem,
}: {
  isOpen: boolean;
  onClose: () => void;
  initialSection?: string | null;
  highlightItem?: string | null;
}) {
  const target = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => target.current?.scrollIntoView({ block: "center" }), 100);
    return () => clearTimeout(timer);
  }, [isOpen, initialSection, highlightItem]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="app-dialog">
        <DialogTitle>How points work</DialogTitle>
        <DialogDescription>Weeks run Monday to Sunday, then points reset.</DialogDescription>
        {SECTIONS.map((section) => (
          <section
            key={section.id}
            ref={(el) => {
              if (el && section.id === initialSection && !highlightItem) target.current = el;
            }}
          >
            <h3 className="text-sm font-bold text-muted-foreground mb-1">{section.title}</h3>
            {section.rules.map((rule) => (
              <div
                key={rule.name}
                ref={(el) => {
                  if (el && rule.name === highlightItem) target.current = el;
                }}
                className={`flex items-start gap-3 py-2 border-t border-border/50 ${
                  rule.name === highlightItem ? "bg-primary/10 rounded-lg px-2" : ""
                }`}
              >
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{rule.name}</span>
                  <span className="block text-xs text-muted-foreground">{rule.description}</span>
                </span>
                <span className="numeral font-bold text-primary">{rule.points}</span>
              </div>
            ))}
          </section>
        ))}
        <section>
          <h3 className="text-sm font-bold text-muted-foreground mb-1">Badges</h3>
          {Object.values(BADGE_DEFINITIONS).map((badge) => (
            <p key={badge.name} className="py-1.5 border-t border-border/50 text-xs text-muted-foreground">
              <span className="block text-sm font-semibold text-foreground">{badge.name}</span>
              {badge.description}
            </p>
          ))}
        </section>
        <section>
          <h3 className="text-sm font-bold text-muted-foreground mb-1">Tips</h3>
          {TIPS.map(([title, tip]) => (
            <p key={title} className="py-1 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{title}:</span> {tip}
            </p>
          ))}
        </section>
      </DialogContent>
    </Dialog>
  );
}
