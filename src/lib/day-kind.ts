// Port of iOS DayKind.swift: a best guess at what kind of day it was.
export function dayKind(names: string[]) {
  const seen = names.filter(
    (n, i) => n.trim() && names.findIndex((m) => m.toLowerCase() === n.toLowerCase()) === i,
  );
  if (!seen.length) return null;
  const set = new Set(seen.map((n) => n.toLowerCase()));
  const known = ["chest", "back", "shoulders", "arms", "legs", "core"];
  if (![...set].every((n) => known.includes(n)))
    return seen.length === 1 ? `${seen[0]} day` : seen.length === 2 ? seen.join(" & ") : "Full body";
  if (set.size === 1) return set.has("legs") ? "Leg day" : `${seen[0]} day`;
  const upper = ["chest", "back", "shoulders", "arms"].filter((n) => set.has(n));
  if (set.has("legs")) {
    if (upper.length >= 2) return "Full body";
    return upper.length ? `Legs & ${upper[0][0].toUpperCase()}${upper[0].slice(1)}` : "Leg day";
  }
  const pushes = set.has("chest") || set.has("shoulders");
  const pulls = set.has("back");
  const within = (allowed: string[]) => [...set].every((n) => allowed.includes(n));
  if (pushes && pulls) return "Upper body";
  if (pushes) return within(["chest", "shoulders", "arms", "core"]) ? "Push day" : null;
  if (pulls) return within(["back", "arms", "core"]) ? "Pull day" : null;
  return set.has("arms") && set.has("core") ? "Arms & Core" : null;
}
