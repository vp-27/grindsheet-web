import { test } from "node:test";
import assert from "node:assert/strict";
import { formatWeight, toLbs, fromLbs } from "../src/lib/weight";
import { classifyInput, parseLine, parseWorkout } from "../src/lib/workout/parser";
import { nameKey, rankExercises } from "../src/lib/workout/matcher";
import { recommendExercises } from "../src/lib/workout/history";
import { computeStrengthTrend } from "../src/lib/strength-trend";
import { calculateTrainingLoad } from "../src/lib/training-load";
import type { ExerciseLog } from "../src/types";

const shape = (text: string) =>
  parseWorkout(text).map((l) => [l.exerciseText, l.weight, l.sets, l.reps]);

test("unit conversion round-trips stored pounds", () => {
  assert.ok(Math.abs(toLbs(fromLbs(185, "kg"), "kg") - 185) < 1e-9);
  assert.equal(formatWeight(225, "lbs"), "225");
  assert.equal(formatWeight(225, "kg"), "102.1");
});

test("parses the formats documented on iOS", () => {
  const cases: [string, unknown[]][] = [
    ["Bench Press 185x5", ["Bench Press", 185, undefined, 5]],
    ["Squat 225 3x5", ["Squat", 225, 3, 5]],
    ["Squat 3x5 @ 225", ["Squat", 225, 3, 5]],
    ["Bench 135x10, 185x5, 205x3", ["Bench", 205, 3, 3]],
    ["Curl 30kg x 10", ["Curl", 30, undefined, 10]],
    ["OHP 95 3 sets of 8", ["OHP", 95, 3, 8]],
    ["315x5x3 deadlift", ["deadlift", 315, 3, 5]],
    ["bench for thirty", ["bench", 30, undefined, undefined]],
    ["leg press fifty for five", ["leg press", 50, undefined, 5]],
    ["squat one thirty five", ["squat", 135, undefined, undefined]],
  ];
  for (const [input, expected] of cases) assert.deepEqual(shape(input)[0], expected, input);
  assert.equal(parseLine("- Row 150x8 (felt heavy)")?.note, "felt heavy");
  assert.equal(parseLine("Curl 30kg x 10")?.unit, "kg");
  assert.deepEqual(shape("bench for 30 and squat for 50").map((l) => l[0]), ["bench", "squat"]);
  assert.equal(shape("bench 135x5 and 185x3").length, 1);
  assert.equal(shape("one arm dumbbell row 50")[0][0], "one arm dumbbell row");
});

test("plain words search and numbers log", () => {
  assert.equal(classifyInput("curl and press"), "search");
  assert.equal(classifyInput("incline press 135"), "workout");
  assert.equal(classifyInput("  "), "empty");
});

test("matches shorthand but keeps variants distinct", () => {
  const list = ["Barbell Bench Press", "Stationary Bike", "Overhead Press", "Pull-Up"].map(
    (name, i) => ({ id: String(i), name, categoryId: "c" }),
  );
  assert.equal(rankExercises("bb bench press", list).matches[0].exercise.name, "Barbell Bench Press");
  assert.equal(rankExercises("OHP", list).matches[0].score, 1);
  assert.equal(nameKey("  PULL   UP "), nameKey("Pull-Up"));
  assert.notEqual(nameKey("Incline Barbell Bench Press"), nameKey("Barbell Bench Press"));
});

const history = (entries: [string, number][]): ExerciseLog[] =>
  entries.map(([exerciseId, minute], i) => ({
    id: String(i), userId: "u", exerciseId, weight: 100,
    timestamp: new Date(minute * 60000).toISOString(),
  }));

test("recommendations blend next exercise, lifetime and recent frequency", () => {
  const now = 40_000;
  const logs = history([
    ["press", 0], ["row", 5], ["press", 180], ["row", 185],
    ["fav", 360], ["fav", 365], ["fav", 370], ["fav", 375], ["fav", 380],
    ["old", 540], ["old", 545], ["old", 550], ["old", 555],
    ["rising", now - 300], ["rising", now - 180], ["rising", now - 70], ["press", now - 10],
  ]);
  assert.deepEqual(
    recommendExercises(logs, ["press", "fav", "rising", "unlogged", "old", "row"], now * 60000),
    ["row", "fav", "rising", "old"],
  );
});

test("strength trend averages capped per-lift changes", () => {
  const day = (n: number) => new Date(2026, 0, n).getTime();
  const lift = (id: string, weights: number[]) => ({
    id, name: id, sessions: weights.map((weight, i) => ({ day: day(i + 1), weight })),
  });
  const trend = computeStrengthTrend([lift("a", [100, 110]), lift("b", [10, 40]), lift("c", [50])]);
  assert.equal(trend.points.at(-1)?.averageChange, 55); // (10 + capped 100) / 2
  assert.equal(trend.points.at(-1)?.liftsUp, 2);
  assert.equal(trend.personalRecords, 2);
  assert.equal(trend.uncountedLifts, 1);
  assert.equal(computeStrengthTrend([lift("a", [100, 110])], day(3)).points.length, 0);
});

test("training load assumes 3x10 when sets and reps are missing", () => {
  const now = new Date(2026, 0, 30, 12);
  const log = { id: "1", userId: "u", exerciseId: "a", weight: 100, timestamp: now.toISOString() };
  const later = new Date(now.getTime() + 1000);
  assert.equal(calculateTrainingLoad([log], later).current, (3 + 5 + 1.5) / 2.5);
  assert.equal(calculateTrainingLoad([{ ...log, sets: 5, reps: 5 }], later).current, (2.5 + 5 + 1.5) / 2.5);
  assert.equal(calculateTrainingLoad([], now).advice[0], "No load yet");
});

test("review rows preselect only confident matches and keep set detail", async () => {
  const { makeEntries, storedNote, weightInLbs } = await import("../src/lib/workout/review");
  const list = [{ id: "bb", name: "Barbell Bench Press", categoryId: "c" }];
  const [match, unknown] = makeEntries(
    parseWorkout("barbell bench press 135x10, 185x5\nzercher carry 50"), list, "lbs",
  );
  assert.equal(match.included, true);
  assert.equal(storedNote(match), "135×10, 185×5");
  assert.equal(weightInLbs(match), 185);
  assert.equal(unknown.exerciseId, "");
  assert.equal(unknown.included, false);
  const [kg] = makeEntries(parseWorkout("barbell bench press 62.25kg x 5"), list, "lbs");
  assert.ok(Math.abs(weightInLbs(kg)! - 137.236) < 0.01);
});

test("plates, streaks and day names", async () => {
  const { platesPerSide, usesBarbell } = await import("../src/lib/plates");
  const { streakInfo } = await import("../src/lib/streak");
  const { dayKind } = await import("../src/lib/day-kind");
  assert.deepEqual(platesPerSide(185, "lbs"), [45, 25]);
  assert.deepEqual(platesPerSide(62.5, "kg"), [20, 1.25]);
  assert.equal(platesPerSide(186, "lbs"), null);
  assert.equal(platesPerSide(45, "lbs"), null);
  assert.equal(usesBarbell("Incline Dumbbell Press"), false);
  const now = new Date(2026, 0, 10, 12);
  const on = (d: number) => new Date(2026, 0, d, 9).toISOString();
  assert.equal(streakInfo([on(10), on(9), on(8), on(6)], now).streak, 3);
  assert.equal(streakInfo([on(9), on(8)], now).streak, 2); // today isn't over
  assert.equal(streakInfo([on(7)], now).streak, 0);
  assert.equal(dayKind(["Chest", "Shoulders", "Arms"]), "Push day");
  assert.equal(dayKind(["Legs", "Core"]), "Leg day");
  assert.equal(dayKind(["Back", "Chest"]), "Upper body");
});

test("records name every holder and your best", async () => {
  const { liftRecords } = await import("../src/lib/records");
  const users = ["a", "b"].map((id) => ({ id, name: id, username: id }));
  const log = (userId: string, weight: number) => ({ id: `${userId}${weight}`, userId, exerciseId: "x", weight, timestamp: "2026-01-01T00:00:00Z" });
  const [record] = liftRecords([log("a", 100), log("b", 120), log("a", 120)], users, [{ id: "x", name: "X", categoryId: "c" }], "a");
  assert.equal(record.weight, 120);
  assert.equal(record.holders.length, 2);
  assert.equal(record.mine, 120);
});
