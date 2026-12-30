import { startOfDay } from "./strength-trend";

export function streakInfo(timestamps: string[], now = new Date()) {
  const days = new Set(timestamps.map((t) => startOfDay(t)));
  const cursor = new Date(startOfDay(now));
  const loggedToday = days.has(cursor.getTime());
  if (!loggedToday) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(cursor.getTime())) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { streak, loggedToday, days };
}
