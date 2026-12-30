import SetsRepsFields, { MAX_REPS, MAX_SETS, parseCount } from "@/components/log/SetsRepsFields";
import WorkoutReview from "@/components/log/WorkoutReview";
import CategoryChips from "@/components/ui/category-chips";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAppContext } from "@/context/useAppContext";
import { useToast } from "@/hooks/use-toast";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { getRows, saveRow } from "@/lib/app-data";
import { platesPerSide, usesBarbell } from "@/lib/plates";
import { editableWeight, formatValue, formatWeight, toLbs } from "@/lib/weight";
import { recommendExercises } from "@/lib/workout/history";
import { nameKey, rankExercises } from "@/lib/workout/matcher";
import { classifyInput, parseWorkout } from "@/lib/workout/parser";
import { makeEntries, storedNote, weightInLbs } from "@/lib/workout/review";
import type { Exercise } from "@/types";
import { categoryColor } from "@/utils/categoryColors";
import * as Dialog from "@radix-ui/react-dialog";
import { CaretLeft as ChevronLeft, CaretRight as ChevronRight, ClipboardText as ClipboardPaste, ArrowElbowDownLeft as CornerDownLeft, Minus, Plus, MagnifyingGlass as Search, Lightning as Zap } from "@phosphor-icons/react";
import { format } from "date-fns";
import { useEffect, useRef, useState } from "react";

interface Prefill {
  weight: string;
  sets: string;
  reps: string;
  note: string;
}
type Step =
  | { name: "pick" }
  | { name: "log"; exerciseId: string; prefill?: Prefill }
  | { name: "create"; text: string; prefill?: Prefill }
  | { name: "review" };

interface Props {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedExerciseId?: string;
  /** render the round button in the nav bar that opens and closes the sheet */
  withNavToggle?: boolean;
}

export default function AddExerciseModal({
  isOpen,
  onOpenChange,
  preselectedExerciseId,
  withNavToggle = false,
}: Props) {
  // The page behind a non-modal sheet must not be reachable while it's open
  useEffect(() => {
    if (!isOpen) return;
    const behind = document.querySelectorAll<HTMLElement>(".app-header, .page-container");
    behind.forEach((el) => (el.inert = true));
    document.body.style.overflow = "hidden";
    return () => {
      behind.forEach((el) => (el.inert = false));
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange} modal={false}>
      {withNavToggle && (
        <Dialog.Trigger asChild>
          <button type="button" className="log-fab ember" aria-label={isOpen ? "Close log sheet" : "Log workout"}>
            <Plus aria-hidden />
          </button>
        </Dialog.Trigger>
      )}
      <Dialog.Portal>
        <div
          className="log-scrim"
          data-state={isOpen ? "open" : "closed"}
          onClick={() => onOpenChange(false)}
        />
        <Dialog.Content
          className="log-sheet"
          // the nav button toggles the sheet itself
          onInteractOutside={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).focus();
          }}
        >
          <Dialog.Close
            className="sheet-handle"
            tabIndex={-1}
            aria-hidden
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          />
          <Sheet preselectedExerciseId={preselectedExerciseId} close={() => onOpenChange(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Mounted only while open, so every visit starts clean. */
function Sheet({
  preselectedExerciseId,
  close,
}: {
  preselectedExerciseId?: string;
  close: () => void;
}) {
  const { categories, exercises, exerciseLogs, addExerciseLogs, loading, refreshData } =
    useAppContext();
  const unit = useWeightUnit();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>(
    preselectedExerciseId ? { name: "log", exerciseId: preselectedExerciseId } : { name: "pick" },
  );
  const [input, setInput] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  // created during this visit, before the refreshed list arrives
  const [created, setCreated] = useState<Exercise[]>([]);
  const all = [...exercises, ...created.filter((c) => !exercises.some((e) => e.id === c.id))];
  const kind = classifyInput(input);
  const inCategory = all.filter((e) => !categoryId || e.categoryId === categoryId);
  const categoryOf = (exercise?: Exercise) => categories.find((c) => c.id === exercise?.categoryId);

  const save = async (logs: Parameters<typeof addExerciseLogs>[0]) => {
    const records = logs.filter((log) => {
      const previous = exerciseLogs.filter((l) => l.exerciseId === log.exerciseId);
      return previous.length > 0 && previous.every((l) => l.weight < log.weight - 0.01);
    });
    await addExerciseLogs(logs);
    const best = records[0];
    toast(
      best
        ? {
            title: "🔥 New personal record",
            description: `${all.find((e) => e.id === best.exerciseId)?.name} at ${formatWeight(best.weight, unit)} ${unit}${records.length > 1 ? `, plus ${records.length - 1} more` : ""}.`,
          }
        : { title: logs.length > 1 ? `Logged ${logs.length} exercises` : "Logged" },
    );
    close();
  };

  /** One clear line goes straight to the filled form; anything else is reviewed. */
  const submitWorkout = (text: string) => {
    const lines = parseWorkout(text);
    if (lines.length !== 1) return setStep({ name: "review" });
    const [entry] = makeEntries(lines, all, unit);
    const lbs = weightInLbs(entry);
    const prefill: Prefill = {
      weight: lbs === null ? "" : editableWeight(lbs, unit),
      sets: entry.sets,
      reps: entry.reps,
      note: storedNote(entry),
    };
    if (entry.exerciseId && entry.confidence === "high" && !entry.isAmbiguous && lbs !== null)
      setStep({ name: "log", exerciseId: entry.exerciseId, prefill });
    else if (!rankExercises(lines[0].exerciseText, all).matches.length)
      setStep({ name: "create", text: titleCase(lines[0].exerciseText), prefill });
    else setStep({ name: "review" });
  };

  const submit = () => {
    if (kind === "workout") return submitWorkout(input);
    if (kind === "search") {
      const top = inCategory.find((e) => e.name.toLowerCase().includes(input.trim().toLowerCase()));
      setStep(top ? { name: "log", exerciseId: top.id } : { name: "create", text: input.trim() });
    }
  };

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) setInput(text);
    } catch {
      toast({ title: "Couldn't read the clipboard", description: "Paste into the box instead." });
    }
  };

  const title = { pick: "Log workout", log: "Log exercise", create: "New exercise", review: "Review workout" }[
    step.name
  ];

  const row = (exercise: Exercise) => {
    const category = categoryOf(exercise);
    const last = exerciseLogs.find((l) => l.exerciseId === exercise.id);
    return (
      <button
        key={exercise.id}
        type="button"
        onClick={() => setStep({ name: "log", exerciseId: exercise.id })}
        className="w-full flex items-center gap-3 px-4 py-3 text-left"
      >
        <span className="flex-1 min-w-0">
          <span className="block truncate font-semibold" style={{ color: categoryColor(category?.name) }}>
            {exercise.name}
          </span>
          <span className="block truncate text-xs text-muted-foreground">
            {[category?.name, exercise.description].filter(Boolean).join(" · ")}
          </span>
        </span>
        {last && (
          <span className="numeral text-sm font-semibold text-muted-foreground">
            {formatWeight(last.weight, unit)} {unit}
          </span>
        )}
        <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
      </button>
    );
  };

  const results =
    kind === "search"
      ? inCategory.filter((e) => e.name.toLowerCase().includes(input.trim().toLowerCase()))
      : recommendExercises(exerciseLogs, inCategory.map((e) => e.id)).flatMap(
          (id) => inCategory.find((e) => e.id === id) ?? [],
        );
  const lines = kind === "workout" ? parseWorkout(input) : [];

  return (
    <>
      <header className="relative flex items-center justify-center px-14 pb-3">
        {step.name !== "pick" && (
          <button
            type="button"
            aria-label="Back"
            onClick={() => setStep({ name: "pick" })}
            className="glass-control absolute left-3 h-10 w-10 grid place-items-center rounded-full"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        <Dialog.Title className="font-bold text-lg h-10 flex items-center">{title}</Dialog.Title>
        {step.name === "pick" && (
          <button
            type="button"
            aria-label="Create exercise"
            onClick={() => setStep({ name: "create", text: kind === "search" ? input.trim() : "" })}
            className="glass-control absolute right-3 h-10 w-10 grid place-items-center rounded-full"
          >
            <Plus className="h-5 w-5" />
          </button>
        )}
      </header>
      <Dialog.Description className="sr-only">
        Search for an exercise, or type a workout such as bench 185x5.
      </Dialog.Description>

      <div className="log-sheet-body" key={step.name}>
        {step.name === "pick" && (
          <>
            <div className="apple-card flex items-start gap-2 px-3 py-1">
              <Search className="h-4 w-4 mt-3.5 text-muted-foreground" aria-hidden />
              <textarea
                aria-label="Search exercises or enter a workout"
                value={input}
                rows={Math.min(5, input.split("\n").length)}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !input.includes("\n")) {
                    e.preventDefault();
                    submit();
                  }
                }}
                placeholder="Search, or type “bench 185x5”"
                autoCapitalize="none"
                spellCheck={false}
                className="flex-1 resize-none bg-transparent py-3 text-base outline-none"
              />
            </div>
            <CategoryChips categories={categories} selected={categoryId} onSelect={setCategoryId} />
            {loading && !all.length && (
              <p role="status" className="text-sm text-muted-foreground">Loading exercises…</p>
            )}
            {kind === "empty" && (
              <div className="apple-card p-4 space-y-2">
                <p className="flex items-center gap-2 text-sm font-bold text-primary">
                  <Zap className="h-4 w-4" aria-hidden /> Log a whole workout at once
                </p>
                <p className="text-sm text-muted-foreground">
                  Type or paste “bench 185x5”, “leg press fifty for five”, or a list from your notes.
                </p>
                <button type="button" onClick={() => void paste()} className="chip bg-muted/60">
                  <ClipboardPaste className="h-4 w-4" aria-hidden /> Paste
                </button>
              </div>
            )}
            {kind === "workout" ? (
              <button type="button" onClick={submit} className="ember w-full flex items-center gap-3 rounded-2xl px-4 py-4 text-left">
                <Zap className="h-5 w-5" aria-hidden />
                <span className="flex-1">
                  <span className="block">
                    {workoutTitle(lines, all, unit)}
                  </span>
                  <span className="block text-xs font-medium opacity-90">
                    You can change everything before it saves
                  </span>
                </span>
                <CornerDownLeft className="h-4 w-4" aria-hidden />
              </button>
            ) : results.length ? (
              <section>
                <h3 className="px-1 pb-1 text-xs font-bold text-muted-foreground">
                  {kind === "search" ? "Matches" : "Suggested next"}
                </h3>
                <div className="apple-card divide-y divide-border/60">{results.map(row)}</div>
              </section>
            ) : (
              !loading && (
                <button
                  type="button"
                  className="apple-card w-full p-4 text-left"
                  onClick={() => setStep({ name: "create", text: input.trim() })}
                >
                  <span className="block font-bold text-primary">Create exercise</span>
                  <span className="text-sm text-muted-foreground">
                    {input.trim() ? `No matches for “${input.trim()}”` : "Nothing here yet"}
                  </span>
                </button>
              )
            )}
          </>
        )}

        {step.name === "log" &&
          (() => {
            const exercise = all.find((e) => e.id === step.exerciseId);
            return exercise ? (
              <LogForm
                key={exercise.id}
                exercise={exercise}
                category={categoryOf(exercise)?.name}
                prefill={step.prefill}
                onSave={save}
              />
            ) : (
              <p role="status" className="text-muted-foreground">Loading exercise…</p>
            );
          })()}

        {step.name === "create" && (
          <CreateForm
            initialName={step.text}
            initialCategory={categoryId}
            exercises={all}
            onSelect={(exercise) => {
              setCreated((list) => [...list, exercise]);
              setStep({ name: "log", exerciseId: exercise.id, prefill: step.prefill });
              void refreshData();
            }}
          />
        )}

        {step.name === "review" && (
          <WorkoutReview text={input} exercises={all} onSave={save} />
        )}
      </div>
    </>
  );
}

/** Says what Return will actually do. */
function workoutTitle(
  lines: ReturnType<typeof parseWorkout>,
  exercises: Exercise[],
  unit: ReturnType<typeof useWeightUnit>,
) {
  if (lines.length !== 1) return `Review ${lines.length} exercises`;
  const [entry] = makeEntries(lines, exercises, unit);
  const match = exercises.find((e) => e.id === entry.exerciseId);
  if (match && entry.confidence === "high" && !entry.isAmbiguous) return `Log ${match.name}`;
  if (!rankExercises(lines[0].exerciseText, exercises).matches.length)
    return `Create “${titleCase(lines[0].exerciseText)}” and log it`;
  return `Check the match for “${lines[0].exerciseText.trim()}”`;
}

const titleCase = (text: string) => text.trim().replace(/\b\p{L}/gu, (c) => c.toUpperCase());

function LogForm({
  exercise,
  category,
  prefill,
  onSave,
}: {
  exercise: Exercise;
  category?: string;
  prefill?: Prefill;
  onSave: (logs: { exerciseId: string; weight: number; note?: string; sets?: number | null; reps?: number | null }[]) => Promise<void>;
}) {
  const { exerciseLogs } = useAppContext();
  const unit = useWeightUnit();
  const history = exerciseLogs.filter((l) => l.exerciseId === exercise.id);
  const last = history[0];
  const [weight, setWeight] = useState(prefill?.weight ?? "");
  const [sets, setSets] = useState(prefill?.sets ?? "");
  const [reps, setReps] = useState(prefill?.reps ?? "");
  const [note, setNote] = useState(prefill?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const color = categoryColor(category);
  // Last time's numbers are the default, shown in gray: what you see is what saves.
  // A typed line ("bench 185x5") already says what happened, so it gets no defaults.
  const usual = prefill ? undefined : last;
  const usualWeight = usual ? editableWeight(usual.weight, unit) : "";
  const usualSets = usual?.sets ? String(usual.sets) : "";
  const usualReps = usual?.reps ? String(usual.reps) : "";
  const shownWeight = weight || usualWeight;
  const value = Number(shownWeight);
  const valid = shownWeight !== "" && Number.isFinite(value) && value >= 0;
  const saveButton = useRef<HTMLButtonElement>(null);
  // Return saves straight away, without popping up the phone keyboard
  useEffect(() => {
    if (usual) saveButton.current?.focus({ preventScroll: true });
  }, [usual]);
  const record = history.length ? Math.max(...history.map((l) => l.weight)) : null;
  const step = unit === "kg" ? 2.5 : 5;
  const plates = valid && usesBarbell(exercise.name) ? platesPerSide(value, unit) : null;

  const nudge = (by: number) => {
    const base = value || 0;
    setWeight(String(Math.max(0, Math.round((base + by) * 100) / 100)));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    setError("");
    try {
      await onSave([
        {
          exerciseId: exercise.id,
          // an untouched default keeps the exact stored pounds
          weight: !weight && usual ? usual.weight : toLbs(value, unit),
          note,
          sets: parseCount(sets || usualSets, MAX_SETS),
          reps: parseCount(reps || usualReps, MAX_REPS),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Try again.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      {/* the lift and its weight are the point of this screen, so they're set into it */}
      <div className="text-center">
        <p className="text-3xl font-extrabold tracking-tight break-words" style={{ color }}>
          {exercise.name}
        </p>
        <p className="text-xs font-semibold text-muted-foreground">
          {[
            category,
            record !== null && `Best ${formatWeight(record, unit)} ${unit}`,
            last && `Last ${format(new Date(last.timestamp), "MMM d")}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      <div className="py-2">
        <div className="flex items-center gap-3">
          <button type="button" aria-label={`Decrease by ${step}`} onClick={() => nudge(-step)} className="h-12 w-12 shrink-0 grid place-items-center rounded-full bg-muted/70 active:scale-95">
            <Minus className="h-5 w-5" />
          </button>
          <label className="flex-1 min-w-0 flex items-baseline justify-center gap-1">
            <span className="sr-only">Weight ({unit})</span>
            <input
              id="weight"
              inputMode="decimal"
              autoComplete="off"
              placeholder={usualWeight || "0"}
              value={weight}
              onChange={(e) => /^\d*\.?\d*$/.test(e.target.value) && setWeight(e.target.value)}
              size={Math.max(1, (weight || usualWeight).length)}
              className="numeral bg-transparent text-center text-6xl font-extrabold outline-none min-w-[2ch] max-w-full placeholder:text-muted-foreground/40"
            />
            <span className="text-lg font-bold text-muted-foreground">{unit}</span>
          </label>
          <button type="button" aria-label={`Increase by ${step}`} onClick={() => nudge(step)} className="h-12 w-12 shrink-0 grid place-items-center rounded-full bg-muted/70 active:scale-95">
            <Plus className="h-5 w-5" />
          </button>
        </div>
        {plates && (
          <p className="text-center text-xs text-muted-foreground mt-2">
            Per side: <span className="numeral font-bold">{plates.map(formatValue).join(" + ")}</span>
          </p>
        )}
      </div>

      <SetsRepsFields
        idPrefix="log"
        sets={sets}
        reps={reps}
        onSets={setSets}
        onReps={setReps}
        setsPlaceholder={usualSets}
        repsPlaceholder={usualReps}
      />
      <Textarea
        aria-label="Note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="How did it feel?"
        rows={2}
        className="resize-none rounded-2xl text-base"
      />
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      {usual && !weight && !sets && !reps && (
        <p className="text-center text-xs text-muted-foreground">Gray is last time. Save to repeat it, or type over it.</p>
      )}
      <button ref={saveButton} type="submit" disabled={!valid || saving} className="ember w-full h-14 rounded-2xl text-lg">
        {saving ? "Saving…" : "Save log"}
      </button>
    </form>
  );
}

function CreateForm({
  initialName,
  initialCategory,
  exercises,
  onSelect,
}: {
  initialName: string;
  initialCategory: string | null;
  exercises: Exercise[];
  onSelect: (exercise: Exercise) => void;
}) {
  const { categories } = useAppContext();
  const [name, setName] = useState(initialName);
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const exact = exercises.filter((e) => nameKey(e.name) === nameKey(name));
  const similar = exact.length
    ? exact
    : nameKey(name).length >= 3
      ? rankExercises(name, exercises, 3).matches.filter((m) => m.score >= 0.6).map((m) => m.exercise)
      : [];

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !categoryId || saving) return;
    setSaving(true);
    setError("");
    try {
      // another device may have added it since the list was loaded
      const latest = await getRows("exercises");
      if (latest.error) throw new Error(latest.error.message);
      let row = latest.data?.find((r) => nameKey(r.name) === nameKey(name));
      if (!row) {
        const result = await saveRow("exercises", {
          name: name.trim(),
          category_id: categoryId,
          description,
        });
        if (result.error) throw new Error(result.error.message);
        row = result.data![0];
      }
      onSelect({ id: row.id, name: row.name, categoryId: row.category_id ?? "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create the exercise.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={create} className="space-y-3">
      <CategoryChips categories={categories} selected={categoryId} onSelect={setCategoryId} allLabel={null} />
      <Input aria-label="Exercise name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Incline Bench Press" className="h-12 rounded-2xl text-base" />
      <Input aria-label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" className="h-12 rounded-2xl text-base" />
      {similar.length > 0 && (
        <section>
          <h3 className="px-1 pb-1 text-xs font-bold text-muted-foreground">
            {exact.length ? "Already exists" : "Did you mean"}
          </h3>
          <div className="apple-card divide-y divide-border/60">
            {similar.map((e) => (
              <button key={e.id} type="button" onClick={() => onSelect(e)} className="w-full flex justify-between px-4 py-3 text-left font-semibold">
                {e.name}
                <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
              </button>
            ))}
          </div>
        </section>
      )}
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
      <button type="submit" disabled={!name.trim() || !categoryId || saving || exact.length > 0} className="ember w-full h-14 rounded-2xl text-lg">
        {saving ? "Creating…" : "Create exercise"}
      </button>
    </form>
  );
}
