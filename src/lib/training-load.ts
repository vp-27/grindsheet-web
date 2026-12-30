// Port of iOS TrainingLoad.swift, strength-log part only: the web has no
// Apple Health, so cardio and watch workouts are not counted.
import type { ExerciseLog } from "@/types";
import { startOfDay } from "./strength-trend";

export const LOAD_LEVELS = [
  { min: 0, title: "Very Low", range: "0–19", color: "#8e8e93" },
  { min: 20, title: "Low", range: "20–39", color: "#007aff" },
  { min: 40, title: "Moderate", range: "40–59", color: "#34c759" },
  { min: 60, title: "High", range: "60–79", color: "#ff9500" },
  { min: 80, title: "Very High", range: "80+", color: "#ff3b30" },
] as const;
export type LoadTrend = "Increasing" | "Steady" | "Decreasing";

const volume = (log: ExerciseLog) => log.weight * (log.sets ?? 3) * (log.reps ?? 10);

function score(logs: ExerciseLog[]) {
  if (!logs.length) return 0;
  const days = new Set(logs.map((l) => startOfDay(l.timestamp))).size;
  const exercises = new Set(logs.map((l) => l.exerciseId)).size;
  return (logs.reduce((t, l) => t + volume(l), 0) / 1000 + days * 5 + exercises * 1.5) / 2.5;
}

const daysBefore = (now: Date, days: number) => {
  const date = new Date(now);
  date.setDate(date.getDate() - days);
  return date.getTime();
};

export function calculateTrainingLoad(logs: ExerciseLog[], now = new Date()) {
  const between = (from: number, to = Infinity) =>
    logs.filter((l) => {
      const t = new Date(l.timestamp).getTime();
      return t >= from && t < to;
    });
  const current = score(between(daysBefore(now, 7)));
  const usual = [1, 2, 3].reduce((t, w) => t + score(between(daysBefore(now, (w + 1) * 7), daysBefore(now, w * 7))), 0) / 3;
  const trend: LoadTrend =
    usual < 10 && current < 10 ? "Steady"
      : current > usual * 1.15 ? "Increasing"
        : current < usual * 0.85 ? "Decreasing"
          : "Steady";
  const history = Array.from({ length: 14 }, (_, i) => {
    const date = startOfDay(daysBefore(now, 13 - i));
    const next = new Date(date);
    next.setDate(next.getDate() + 1);
    return { date, load: score(between(date, next.getTime())) };
  });
  const level = [...LOAD_LEVELS].reverse().find((l) => Math.round(current) >= l.min) ?? LOAD_LEVELS[0];
  return { current, usual, trend, level, history, advice: advice(history.some((d) => d.load > 0), level.title, trend) };
}

function advice(hasLoad: boolean, level: string, trend: LoadTrend): [string, string] {
  if (!hasLoad) return ["No load yet", "Log a lift and your load will start building."];
  const down = trend === "Decreasing";
  switch (level) {
    case "Very Low":
      return down
        ? ["You've eased off", "Well below your usual week. A good time to get back under the bar."]
        : ["Light week", "Plenty of room to train. Pick a lift and log it."];
    case "Low":
      return down
        ? ["Lighter than usual", "You have room to add a session without overdoing it."]
        : ["Room to push", "An easy week so far. You can add a session without overreaching."];
    case "Moderate":
      return ["Right in the zone", "A solid, sustainable load. Keep this rhythm going."];
    case "High":
      return trend === "Increasing"
        ? ["Ramping up fast", "Your load is climbing quickly. Sleep and food matter most right now."]
        : ["Heavy week", "You're working hard. One lighter day will help you stay fresh."];
    default:
      return ["Time to recover", "A very heavy week. An easy or rest day will help you come back stronger."];
  }
}
