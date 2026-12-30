// Competition banter. {name} is replaced with the leader's name.
const ZERO = [
  "Your gym card is just a keychain accessory at this point.",
  "You log more rest days than workouts.",
  "If laziness was a sport, you'd be world champ.",
  "Your muscles are in witness protection.",
  "Even your shadow skips leg day.",
  "You're the reason the dumbbells collect dust.",
  "Your PR? Personal Retreat.",
  "The only thing you're lifting is expectations—then dropping them.",
  "You've got more excuses than reps.",
  "Your gains are missing—have you checked the lost and found?",
  "You rest so much, your Fitbit thinks you're dead.",
  "The treadmill misses you. It told me.",
  "You're the before photo in every ad.",
  "Your sweat glands filed for unemployment.",
  "You're one workout away from a comeback. And you keep missing it.",
  "If you worked out as much as you talk about it, you'd be in first place.",
  "Your gym shoes are in mint condition.",
  "Even the yoga mats are judging you.",
  "You're the before image in before and after.",
  "Your biceps are on a milk carton—missing since January.",
];
const SECOND = [
  "First place but make it fancy",
  "You're the sequel nobody asked for.",
  "You're the plot twist where the hero almost wins.",
  "Second place: the shadow of greatness.",
  "You're the warm-up act for the real champion.",
  "Almost there, but almost doesn't count in fitness.",
  "Second place: where effort meets reality.",
  "You're the runner-up in a one-person race.",
  "Second place: the silver lining of losing.",
  "You're the backup plan for victory.",
  "Second place: the art of being nearly unstoppable.",
  "You're the reason first place looks so good.",
  "Second place: the ultimate motivator for next time.",
  "You're the benchmark for everyone else's success.",
  "Second place: the proof that you're almost elite.",
  "You're the NPC in someone else's fitness journey.",
  "Second place: the influencer of mediocrity.",
  "You're the Spotify ad between first place's PRs.",
  "Second place: the plot twist no one saw coming, but no one cared about either.",
  "You're the TikTok trend that peaked too soon.",
  "{name} is writing your fitness obituary.",
  "Second place: {name} is using your effort as a warm-up.",
  "You're the reason {name} sleeps easy at night.",
  "{name} called—they said thanks for the easy win.",
  "Second place: {name} is the main character, and you're the side quest.",
];
const THIRD = [
  "Bronze is just warm-up 🥉",
  "Podium's getting cold 🧊",
  "Third place: the consolation prize of effort.",
  "You're the reason second place feels better about themselves.",
  "{name} and second place are sharing a laugh at your expense.",
  "Third place: the participation trophy of podiums.",
  "You're the buffer between greatness and mediocrity.",
  "{name} is using your effort as a cooldown.",
  "Third place: the sidekick of the sidekick.",
  "You're the reason the podium has three steps.",
  "{name} called—they said thanks for keeping the podium warm.",
];

// keep the same line while moving around the app
const chosen = new Map<string, string>();
const pick = (key: string, lines: string[]) => {
  const line = chosen.get(key) ?? lines[Math.floor(Math.random() * lines.length)];
  chosen.set(key, line);
  return line;
};

export function roast({
  week,
  rank,
  total,
  points,
  leader,
  closeRace,
}: {
  week: string;
  rank: number;
  total: number;
  points: number;
  leader: string;
  closeRace: boolean;
}) {
  if (points === 0) return pick(`${week}:zero`, ZERO);
  if (rank === 1) return closeRace ? "Crown's getting heavy 👑" : "Untouchable right now";
  if (rank === 2) return pick(`${week}:second`, SECOND).replace("{name}", leader);
  if (rank === 3) return pick(`${week}:third`, THIRD).replace("{name}", leader);
  if (rank <= total / 2) return "Mediocrity loves company";
  if (rank === total && total > 1) return "Rock bottom has great WiFi";
  return "Gravity seems stronger for you";
}
