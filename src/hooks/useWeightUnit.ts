import { useSyncExternalStore } from "react";
import type { WeightUnit } from "@/lib/weight";

const KEY = "weightUnit";
const listeners = new Set<() => void>();
const read = (): WeightUnit => {
  try {
    return localStorage.getItem(KEY) === "kg" ? "kg" : "lbs";
  } catch {
    return "lbs";
  }
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};
export function setWeightUnit(unit: WeightUnit) {
  localStorage.setItem(KEY, unit);
  listeners.forEach((listener) => listener());
}
export const useWeightUnit = () =>
  useSyncExternalStore(subscribe, read, (): WeightUnit => "lbs");
