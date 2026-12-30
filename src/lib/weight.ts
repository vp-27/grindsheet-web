// Storage is always pounds. Convert only at the edges: display and input.
export type WeightUnit = "lbs" | "kg";
const LBS_PER_KG = 2.2046226218;

export const fromLbs = (lbs: number, unit: WeightUnit) =>
  unit === "kg" ? lbs / LBS_PER_KG : lbs;
export const toLbs = (value: number, unit: WeightUnit) =>
  unit === "kg" ? value * LBS_PER_KG : value;

/** Whole numbers have no decimals, everything else one. */
export function formatValue(value: number) {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
export const formatWeight = (lbs: number, unit: WeightUnit) =>
  formatValue(fromLbs(lbs, unit));
/** Text for an editable field, up to two decimals. */
export const editableWeight = (lbs: number, unit: WeightUnit) =>
  String(Math.round(fromLbs(lbs, unit) * 100) / 100);
