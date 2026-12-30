// Port of iOS WorkoutLanguage.swift: spoken-style text to the compact form the
// parser understands ("leg press fifty for five" -> "leg press 50 x 5").
const UNITS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19,
};
const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90,
};
const BEFORE = new Set(["for", "at", "@", "x", "×", "by", "of"]);
const AFTER = new Set([
  "for", "x", "×", "by", "and", "then", "set", "sets", "rep", "reps", "time",
  "times", "lb", "lbs", "pound", "pounds", "kg", "kgs", "kilo", "kilos",
  "kilogram", "kilograms",
]);

const unit = (w?: string) => (w && Object.hasOwn(UNITS, w) ? UNITS[w] : undefined);
const ten = (w?: string) => (w && Object.hasOwn(TENS, w) ? TENS[w] : undefined);
const isNumberWord = (w: string) =>
  unit(w) !== undefined || ten(w) !== undefined || w === "hundred";
const oneToNine = (n?: number) => n !== undefined && n >= 1 && n <= 9;

/** Reads one number starting at `start`: "forty five", "two twenty five". */
function chunk(w: string[], start: number) {
  let i = start;
  let value: number;
  if (w[i] === "a" && w[i + 1] === "hundred") {
    value = 1;
    i += 1;
  } else if (unit(w[i]) !== undefined) {
    value = unit(w[i])!;
    i += 1;
  } else if (ten(w[i]) !== undefined) {
    value = ten(w[i])!;
    i += 1;
    if (oneToNine(unit(w[i]))) value += unit(w[i++])!;
    return { value, length: i - start };
  } else return null;

  if (w[i] === "hundred") {
    let total = value * 100;
    i += 1;
    let j = i;
    if (w[j] === "and" && (unit(w[j + 1]) ?? ten(w[j + 1])) !== undefined) j += 1;
    if (ten(w[j]) !== undefined) {
      total += ten(w[j++])!;
      if (oneToNine(unit(w[j]))) total += unit(w[j++])!;
      return { value: total, length: j - start };
    }
    if ((unit(w[j]) ?? 0) > 0) return { value: total + unit(w[j])!, length: j + 1 - start };
    return { value: total, length: i - start };
  }
  if (oneToNine(value)) {
    // gym speak: "one thirty five" = 135, "three fifteen" = 315
    if (ten(w[i]) !== undefined) {
      let total = value * 100 + ten(w[i])!;
      let j = i + 1;
      if (oneToNine(unit(w[j]))) total += unit(w[j++])!;
      return { value: total, length: j - start };
    }
    const teen = unit(w[i]);
    if (teen !== undefined && teen >= 10) return { value: value * 100 + teen, length: i + 1 - start };
  }
  return { value, length: i - start };
}

function convertNumberWords(line: string) {
  const tokens: { core: string; trailing: string }[] = [];
  for (const piece of line.split(" ").filter(Boolean)) {
    const trailing = piece.match(/[,.;:!?]*$/)![0];
    const text = piece.slice(0, piece.length - trailing.length);
    const parts = text.split("-").filter(Boolean);
    if (parts.length > 1 && parts.every((p) => isNumberWord(p.toLowerCase())))
      parts.forEach((core, i) =>
        tokens.push({ core, trailing: i === parts.length - 1 ? trailing : "" }),
      );
    else tokens.push({ core: text, trailing });
  }
  const words = tokens.map((t) => t.core.toLowerCase());
  const output: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const starts = isNumberWord(words[i]) || (words[i] === "a" && words[i + 1] === "hundred");
    const found = starts ? chunk(words, i) : null;
    if (!found) {
      output.push(tokens[i].core + tokens[i].trailing);
      i += 1;
      continue;
    }
    const end = i + found.length;
    const previous = words[i - 1];
    const next = words[end];
    // "one arm dumbbell row" is a name, so convert only where context says quantity
    const isQuantity =
      found.length > 1 ||
      end === words.length ||
      (previous !== undefined && (BEFORE.has(previous) || /^\d/.test(previous))) ||
      (next !== undefined && (AFTER.has(next) || /^\d/.test(next)));
    if (isQuantity) output.push(String(found.value) + tokens[end - 1].trailing);
    else for (let k = i; k < end; k++) output.push(tokens[k].core + tokens[k].trailing);
    i = end;
  }
  return output.join(" ");
}

export function normalize(line: string) {
  return convertNumberWords(line.trim())
    .replace(/^\s*(?:i\s+)?(?:just\s+|also\s+)?(?:did|do|done|log|logged|add|added|lifted|hit|got|finished)\s+/i, "")
    .replace(/(\d+(?:\.\d+)?)\s+by\s+(\d+(?:\.\d+)?)/gi, "$1x$2")
    .replace(/\bfor\s+(\d+)\s*(reps?|times|sets?)\b/gi, "$1 $2")
    .replace(/(\d+(?:\.\d+)?)(\s*(?:lbs?|pounds?|kgs?|kilograms?|kilos?))?\s+for\s+(\d+)\b/gi, "$1$2 x $3")
    .replace(/\b(?:for|at)\s+(?=\d)|@\s*(?=\d)/gi, "")
    .replace(/\b(?:times|each)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Whether the text reads like an exercise name rather than numbers and units. */
const hasExerciseWords = (text: string) =>
  /\p{L}/u.test(
    text
      .replace(/\([^)]*\)/g, " ")
      .replace(/(?<=\d)\s*[x×]\s*(?=\d)/gi, " ")
      .replace(/\b(?:lbs?|pounds?|kgs?|kilograms?|kilos?|sets?|reps?|times|of|for|at|by|x)\b|[\d.×@*,]/gi, " "),
  );

/** Splits on "and" / "then" / ";" outside parentheses. */
function clauses(line: string) {
  const parens = [...line.matchAll(/\([^)]*\)/g)].map((m) => [m.index, m.index + m[0].length]);
  const breaks = [...line.matchAll(/\s+(?:and|then)\s+|\s*;\s*|\s+\+\s+/gi)].filter(
    (m) => !parens.some(([a, b]) => m.index < b && m.index + m[0].length > a),
  );
  const pieces: string[] = [];
  let cursor = 0;
  for (const m of breaks) {
    pieces.push(line.slice(cursor, m.index));
    cursor = m.index + m[0].length;
  }
  pieces.push(line.slice(cursor));
  const result: string[] = [];
  for (const piece of pieces.map((p) => p.trim()).filter(Boolean)) {
    if (result.length && !hasExerciseWords(piece)) result[result.length - 1] += `, ${piece}`;
    else result.push(piece);
  }
  return result;
}

export const workoutLines = (text: string) =>
  text.split(/\r?\n/).flatMap((raw) => {
    const line = normalize(raw);
    return line ? clauses(line) : [];
  });
