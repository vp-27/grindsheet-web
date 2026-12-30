import type { Database } from "@/integrations/supabase/types";

type Row<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export const DEMO_USER_ID = "demo-you";
export const DEMO_DATA_EVENT = "grindsheet:demo-data";
const MODE_KEY = "grindsheet:demo-mode";
// bump when the sample data changes, so returning visitors get the new set
const DATA_KEY = "grindsheet:demo:v2";

export interface DemoData {
  version: 1;
  profiles: Row<"profiles">[];
  categories: Row<"categories">[];
  exercises: Row<"exercises">[];
  exercise_logs: Row<"exercise_logs">[];
}

let demoMode: boolean | undefined;
export const isDemoActive = () => {
  if (demoMode !== undefined) return demoMode;
  try {
    demoMode = sessionStorage.getItem(MODE_KEY) === "true";
  } catch {
    demoMode = false;
  }
  return demoMode;
};
export const setDemoActive = (active: boolean) => {
  if (active) sessionStorage.setItem(MODE_KEY, "true");
  else {
    try {
      sessionStorage.removeItem(MODE_KEY);
    } catch {
      /* Exit remains possible if storage becomes unavailable. */
    }
  }
  demoMode = active;
};

export function createDemoData(now = new Date()): DemoData {
  const created_at = now.toISOString();
  const profiles = [
    "Alex Morgan",
    "Sam Rivera",
    "Jordan Lee",
    "Taylor Brooks",
  ].map((name, i) => ({
    id: i === 0 ? DEMO_USER_ID : `demo-friend-${i}`,
    name,
    username: i === 0 ? "alex" : name.toLowerCase().replace(" ", "_"),
    avatar_url: null,
    created_at,
  }));
  const categories = ["Chest", "Back", "Legs", "Shoulders", "Arms", "Core"].map(
    (name, i) => ({
      id: `demo-category-${i}`,
      name,
      description: `${name} exercises`,
      user_id: null,
      created_at,
    }),
  );
  // name, category, starting weight, sets, reps, jump per step
  const exerciseDefinitions = [
    ["Bench Press", 0, 115, 4, 5, 5],
    ["Incline Dumbbell Press", 0, 35, 3, 10, 5],
    ["Barbell Row", 1, 95, 4, 8, 5],
    ["Lat Pulldown", 1, 85, 3, 10, 5],
    ["Squat", 2, 145, 5, 5, 10],
    ["Romanian Deadlift", 2, 135, 3, 8, 10],
    ["Shoulder Press", 3, 35, 3, 8, 2.5],
    ["Dumbbell Curl", 4, 20, 3, 12, 2.5],
    ["Cable Crunch", 5, 40, 3, 15, 5],
  ] as const;
  const exercises = exerciseDefinitions.map(([name, categoryIndex], i) => ({
    id: `demo-exercise-${i}`,
    name,
    category_id: categories[categoryIndex].id,
    description: "",
    user_id: null,
    created_at,
  }));
  // progress isn't a straight line: stalls and the odd back-off session
  const steps = [0, 0, 1, 1, 2, 1, 2, 3, 3, 4, 3, 4, 5, 5, 6];
  const notes: Record<string, string> = {
    "0-0": "Moved fast. Try the next jump soon.",
    "2-4": "Depth felt solid today.",
    "4-2": "Grip gave out first.",
    "8-6": "Cut the last set short.",
  };
  const exercise_logs: DemoData["exercise_logs"] = [];
  for (let day = 42; day >= 0; day -= 2) {
    profiles.forEach((profile, userIndex) => {
      const trained = exerciseDefinitions
        .map((_, i) => i)
        .filter((i) => (i + day / 2) % 3 === 0);
      trained.forEach((exerciseIndex, order) => {
        const [, , baseline, sets, reps, jump] = exerciseDefinitions[exerciseIndex];
        const date = new Date(now);
        date.setDate(date.getDate() - day);
        date.setHours(9 + userIndex, order * 9, 0, 0);
        if (date > now) date.setTime(now.getTime() - (userIndex * 60 + trained.length - order) * 60000);
        const session = Math.floor(((42 - day) / 42) * (steps.length - 1));
        // each person is ahead on different lifts, so the records are shared
        const edge = (exerciseIndex + userIndex) % 4 === 0 ? 3 : userIndex % 3;
        exercise_logs.push({
          id: `demo-log-${userIndex}-${day}-${exerciseIndex}`,
          user_id: profile.id,
          exercise_id: exercises[exerciseIndex].id,
          weight: baseline + (steps[session] + edge) * jump,
          sets,
          reps,
          timestamp: date.toISOString(),
          note: userIndex === 0 ? (notes[`${exerciseIndex}-${day}`] ?? null) : null,
        });
      });
    });
  }
  return { version: 1, profiles, categories, exercises, exercise_logs };
}

export function readDemoData(): DemoData {
  try {
    const stored = JSON.parse(localStorage.getItem(DATA_KEY) || "null");
    if (
      stored?.version === 1 &&
      ["profiles", "categories", "exercises", "exercise_logs"].every((key) =>
        Array.isArray(stored[key]),
      )
    ) {
      return stored;
    }
  } catch {
    /* Recover an outdated or malformed demo without touching account data. */
  }
  const data = createDemoData();
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
  return data;
}

export function writeDemoData(data: DemoData) {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
  window.dispatchEvent(new Event(DEMO_DATA_EVENT));
}
