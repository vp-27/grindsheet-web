import type { WeightUnit } from "./weight";

const BAR = { lbs: 45, kg: 20 };
const PLATES = { lbs: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5, 1.25] };

export const usesBarbell = (name: string) =>
  /barbell|bench press|squat|deadlift/i.test(name) &&
  !/dumbbell|machine|goblet|split|smith|hack|cable/i.test(name);

/** Plates for one side of the bar, or null when the total can't be loaded exactly. */
export function platesPerSide(total: number, unit: WeightUnit) {
  let rest = (total - BAR[unit]) / 2;
  if (!(rest > 0)) return null;
  const result: number[] = [];
  for (const plate of PLATES[unit])
    while (rest >= plate - 1e-6) {
      result.push(plate);
      rest -= plate;
    }
  return rest < 1e-6 ? result : null;
}
