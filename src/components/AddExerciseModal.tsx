import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CategoryDialog, ExerciseDialog } from "@/components/ui/shared-dialogs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { useAppContext } from "@/context/useAppContext";
import { useToast } from "@/hooks/use-toast";
import type { Row } from "@/lib/app-data";
import { mobileToast } from "@/lib/mobile-toast-utils";
import { cn } from "@/lib/utils";
import {
  getCategoryColors,
  getCategoryKeyByName,
} from "@/utils/categoryColors";
import { Plus } from "lucide-react";
import SetsRepsFields, {
  MAX_REPS,
  MAX_SETS,
  parseCount,
} from "@/components/log/SetsRepsFields";
import WorkoutReview from "@/components/log/WorkoutReview";
import { useWeightUnit } from "@/hooks/useWeightUnit";
import { editableWeight, formatWeight, toLbs } from "@/lib/weight";
import { recommendExercises } from "@/lib/workout/history";
import { classifyInput } from "@/lib/workout/parser";
import React, { useEffect, useMemo, useRef, useState } from "react";

interface AddExerciseModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedExerciseId?: string;
  preselectedCategoryId?: string;
  withNavToggle?: boolean;
}

const AddExerciseModal: React.FC<AddExerciseModalProps> = ({
  isOpen,
  onOpenChange,
  preselectedExerciseId,
  preselectedCategoryId,
  withNavToggle = false,
}) => {
  const {
    categories,
    exercises,
    exerciseLogs,
    addExerciseLog,
    addExerciseLogs,
    loading,
  } = useAppContext();
  const unit = useWeightUnit();
  const { profile } = useAuth();
  const { toast } = useToast();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dragStart = useRef<number | null>(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("");
  const [weight, setWeight] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [sets, setSets] = useState("");
  const [reps, setReps] = useState("");
  const [input, setInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal states for adding new categories/exercises
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [localCategories, setLocalCategories] = useState(categories);
  const [localExercises, setLocalExercises] = useState(exercises);

  // Update local state when context changes
  useEffect(() => {
    setLocalCategories(categories);
  }, [categories]);

  useEffect(() => {
    setLocalExercises(exercises);
  }, [exercises]);

  // Reset form when modal closes or opens, using preselected values if provided
  useEffect(() => {
    if (!isOpen) {
      setSelectedCategoryId("");
      setSelectedExerciseId("");
      setWeight("");
      setNote("");
      setSets("");
      setReps("");
      setInput("");
    } else {
      setSelectedCategoryId(preselectedCategoryId || "");
      setSelectedExerciseId(""); // Set exercise after category
    }
  }, [isOpen, preselectedCategoryId]);

  // When category changes and preselectedExerciseId is provided, set exercise if it matches
  useEffect(() => {
    if (
      isOpen &&
      preselectedExerciseId &&
      selectedCategoryId &&
      localExercises.some(
        (e) =>
          e.id === preselectedExerciseId && e.categoryId === selectedCategoryId,
      )
    ) {
      setSelectedExerciseId(preselectedExerciseId);
    }
  }, [isOpen, preselectedExerciseId, selectedCategoryId, localExercises]);

  // Filter exercises based on selected category
  const filteredExercises = localExercises.filter(
    (exercise) => exercise.categoryId === selectedCategoryId,
  );

  // Get selected category for styling
  const selectedCategory = localCategories.find(
    (cat) => cat.id === selectedCategoryId,
  );
  const categoryColors = useMemo(() => {
    if (!selectedCategory) return null;
    const categoryKey = getCategoryKeyByName(selectedCategory.name);
    return getCategoryColors(categoryKey);
  }, [selectedCategory]);

  // Handlers for adding new categories/exercises
  const handleCategoryAdded = (newCategory: Row<"categories">) => {
    setLocalCategories((prev) => [...prev, newCategory]);
    setSelectedCategoryId(newCategory.id);
    setSelectedExerciseId("");
    setIsAddCategoryOpen(false);
  };

  const handleExerciseAdded = (newExercise: Row<"exercises">) => {
    const exerciseWithCategoryId = {
      ...newExercise,
      categoryId: newExercise.category_id,
    };
    setLocalExercises((prev) => [
      ...prev.filter((e) => e.id !== newExercise.id),
      exerciseWithCategoryId,
    ]);
    setSelectedCategoryId(newExercise.category_id ?? "");
    setSelectedExerciseId(newExercise.id);
    setIsAddExerciseOpen(false);
  };

  const kind = classifyInput(input);
  const pickExercise = (id: string) => {
    const exercise = localExercises.find((e) => e.id === id);
    if (!exercise) return;
    setSelectedCategoryId(exercise.categoryId);
    setSelectedExerciseId(id);
    setInput("");
  };
  // Search results while typing words, otherwise likely next exercises
  const chips =
    kind === "search"
      ? localExercises
          .filter((e) =>
            e.name.toLowerCase().includes(input.trim().toLowerCase()),
          )
          .slice(0, 6)
          .map((e) => e.id)
      : recommendExercises(
          exerciseLogs,
          localExercises.map((e) => e.id),
        );
  const lastLog = exerciseLogs.find(
    (log) => log.exerciseId === selectedExerciseId,
  );
  const useLast = () => {
    if (!lastLog) return;
    setWeight(editableWeight(lastLog.weight, unit));
    setSets(lastLog.sets ? String(lastLog.sets) : "");
    setReps(lastLog.reps ? String(lastLog.reps) : "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!selectedExerciseId || !weight) {
      mobileToast.critical(
        "Missing information",
        "Please select an exercise and enter the weight.",
      );
      return;
    }

    const weightValue = parseFloat(weight);
    if (!Number.isFinite(weightValue) || weightValue < 0) {
      mobileToast.critical(
        "Invalid weight",
        "Please enter a valid weight value (0 for bodyweight exercises).",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await addExerciseLog({
        userId: profile?.id || "",
        exerciseId: selectedExerciseId,
        weight: toLbs(weightValue, unit),
        note: note,
        sets: parseCount(sets, MAX_SETS),
        reps: parseCount(reps, MAX_REPS),
      });

      mobileToast.exerciseLogged();

      onOpenChange(false);
    } catch (error) {
      mobileToast.genericError(
        error instanceof Error
          ? error.message
          : "Failed to log exercise. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        {withNavToggle && (
          <DialogTrigger asChild>
            <button
              type="button"
              className="exercise-nav-toggle exercise-nav-trigger"
              aria-label="Add exercise"
            >
              <Plus aria-hidden="true" />
            </button>
          </DialogTrigger>
        )}
        <DialogContent
          className={cn(
            "exercise-sheet",
            withNavToggle && "exercise-sheet--nav",
          )}
          overlayClassName={
            withNavToggle ? "exercise-sheet-nav-overlay" : undefined
          }
          hideCloseButton={withNavToggle}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            headingRef.current?.focus({ preventScroll: true });
          }}
        >
          <div className="exercise-sheet-clip">
          <div
            className="exercise-sheet-panel"
           
            style={
              categoryColors
                ? { boxShadow: `0 -8px 32px ${categoryColors.primary}30` }
                : undefined
            }
          >
            {/* Handle bar: drag it down to dismiss */}
            <div
              className="flex justify-center pt-3 pb-2 cursor-grab active:cursor-grabbing touch-none"
              onPointerDown={(e) => {
                dragStart.current = e.clientY;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerUp={(e) => {
                if (dragStart.current !== null && e.clientY - dragStart.current > 60)
                  onOpenChange(false);
                dragStart.current = null;
              }}
            >
              <div className="w-12 h-1 bg-muted-foreground/30 dark:bg-white/40 rounded-full" />
            </div>

            {/* Modal header */}
            <div className="px-6 pb-4">
              <DialogTitle
                className="text-xl font-bold"
                ref={headingRef}
                tabIndex={-1}
              >
                Log exercise
              </DialogTitle>
              <DialogDescription>
                Pick an exercise, or type your whole workout.
              </DialogDescription>
            </div>

            <div className="px-6 pb-4 space-y-3">
              <Textarea
                aria-label="Search exercises or enter a workout"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                rows={kind === "workout" ? 3 : 1}
                placeholder="Search, or type “bench 185x5”"
                className="resize-none min-h-11 rounded-xl"
              />
              {loading && (
                <p role="status" className="text-sm text-muted-foreground">
                  Loading exercises…
                </p>
              )}
              {kind !== "workout" && (
                <div className="flex flex-wrap gap-2">
                  {chips.map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={id === selectedExerciseId}
                      onClick={() => pickExercise(id)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-sm",
                        id === selectedExerciseId
                          ? "border-primary bg-primary/10"
                          : "border-border",
                      )}
                    >
                      {localExercises.find((e) => e.id === id)?.name}
                    </button>
                  ))}
                  {kind === "search" && !chips.length && (
                    <p className="text-sm text-muted-foreground">
                      No matching exercise. Create it with the + below.
                    </p>
                  )}
                </div>
              )}
            </div>

            {kind === "workout" && (
              <WorkoutReview
                text={input}
                exercises={localExercises}
                onSave={async (logs) => {
                  await addExerciseLogs(logs);
                  mobileToast.exerciseLogged();
                  onOpenChange(false);
                }}
              />
            )}

            {/* Modal form content */}
            <form
              onSubmit={handleSubmit}
              hidden={kind === "workout"}
              className="space-y-4 px-6 pb-6"
            >
              {/* Category Selection */}
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <div className="flex gap-2">
                  <Select
                    value={selectedCategoryId}
                    onValueChange={(id) => {
                      // Radix reports "" when value and options change together
                      if (!id) return;
                      setSelectedCategoryId(id);
                      setSelectedExerciseId("");
                    }}
                  >
                    <SelectTrigger
                      id="category"
                      className="flex-1 rounded-lg border border-[rgba(200,200,200,0.7)] dark:border-[rgba(80,80,80,0.7)] bg-white dark:bg-[#1c1c1e] focus:border-primary focus:ring-0 h-10 text-sm shadow-sm"
                    >
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent className="apple-card border border-[rgba(200,200,200,0.7)] dark:border-[rgba(80,80,80,0.7)] bg-white dark:bg-[#1c1c1e] backdrop-blur-md shadow-md">
                      {localCategories.map((category) => (
                        <SelectItem
                          key={category.id}
                          value={category.id}
                          className="rounded-lg"
                        >
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <button
                    type="button"
                    onClick={() => setIsAddCategoryOpen(true)}
                    aria-label="Add new category"
                    className="shrink-0 rounded-full h-10 w-10 flex items-center justify-center focus:outline-none brand-add-button group active:scale-95"
                  >
                    <Plus className="h-4 w-4 transition-all duration-300 group-active:scale-110" />
                  </button>
                </div>
              </div>

              {/* Exercise Selection */}
              <div className="space-y-2">
                <Label htmlFor="exercise">Exercise</Label>
                <div className="flex gap-2">
                  <Select
                    value={selectedExerciseId}
                    onValueChange={(id) => id && setSelectedExerciseId(id)}
                    disabled={!selectedCategoryId}
                  >
                    <SelectTrigger
                      id="exercise"
                      className="flex-1 rounded-lg border border-[rgba(200,200,200,0.7)] dark:border-[rgba(80,80,80,0.7)] bg-white dark:bg-[#1c1c1e] focus:border-primary focus:ring-0 h-10 text-sm shadow-sm"
                    >
                      <SelectValue
                        placeholder={
                          selectedCategoryId
                            ? "Select exercise"
                            : "Category first"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="apple-card border border-[rgba(200,200,200,0.7)] dark:border-[rgba(80,80,80,0.7)] bg-white dark:bg-[#1c1c1e] backdrop-blur-md shadow-md">
                      {filteredExercises.length > 0 ? (
                        filteredExercises.map((exercise) => (
                          <SelectItem
                            key={exercise.id}
                            value={exercise.id}
                            className="rounded-lg"
                          >
                            {exercise.name}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem
                          value="none"
                          disabled
                          className="rounded-lg"
                        >
                          No exercises found
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  <button
                    type="button"
                    onClick={() => setIsAddExerciseOpen(true)}
                    disabled={!selectedCategoryId}
                    aria-label="Add new exercise"
                    className={cn(
                      "shrink-0 rounded-full h-10 w-10 flex items-center justify-center focus:outline-none transition-all duration-300 group",
                      !selectedCategoryId
                        ? "brand-add-button opacity-50 cursor-not-allowed"
                        : "shadow-lg active:scale-95",
                    )}
                    style={
                      selectedCategoryId && categoryColors
                        ? {
                            backgroundColor: categoryColors.primary,
                            boxShadow: `0 8px 16px -4px ${categoryColors.primary}40, 0 4px 8px -2px ${categoryColors.primary}30`,
                            color: "white",
                          }
                        : undefined
                    }
                  >
                    <Plus
                      className={cn(
                        "h-4 w-4 transition-all duration-300",
                        selectedCategoryId ? "group-active:scale-110" : "",
                      )}
                    />
                  </button>
                </div>
              </div>

              {/* Weight Input */}
              <div className="space-y-2">
                <div className="flex justify-between items-center gap-2">
                  <Label htmlFor="weight">Weight ({unit})</Label>
                  {lastLog && (
                    <button
                      type="button"
                      onClick={useLast}
                      className="text-xs text-muted-foreground underline underline-offset-2"
                    >
                      Last: {formatWeight(lastLog.weight, unit)} {unit}
                      {lastLog.sets ? ` · ${lastLog.sets} sets` : ""}
                      {lastLog.reps ? ` × ${lastLog.reps} reps` : ""}
                    </button>
                  )}
                </div>
                <Input
                  id="weight"
                  type="number"
                  step="any"
                  min="0"
                  value={weight}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Only allow numeric input (including decimals)
                    if (value === "" || /^\d*\.?\d*$/.test(value)) {
                      setWeight(value);
                    }
                  }}
                  onKeyDown={(e) => {
                    // Prevent non-numeric characters except for allowed keys
                    if (
                      !/[0-9.]/.test(e.key) &&
                      ![
                        "Backspace",
                        "Delete",
                        "Tab",
                        "Escape",
                        "Enter",
                        "ArrowLeft",
                        "ArrowRight",
                        "ArrowUp",
                        "ArrowDown",
                      ].includes(e.key)
                    ) {
                      e.preventDefault();
                    }
                  }}
                  placeholder="Enter weight"
                  className="w-full rounded-xl border border-[rgba(200,200,200,0.7)] dark:border-[rgba(80,80,80,0.7)] bg-white dark:bg-[#1c1c1e] focus:border-primary focus:ring-0 text-lg h-12 shadow-sm"
                />
              </div>

              <SetsRepsFields
                idPrefix="log"
                sets={sets}
                reps={reps}
                onSets={setSets}
                onReps={setReps}
              />

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="note">Notes (optional)</Label>
                <Textarea
                  id="note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add any notes about your set..."
                  className="resize-none h-20 rounded-xl border border-[rgba(200,200,200,0.7)] dark:border-[rgba(80,80,80,0.7)] bg-white dark:bg-[#1c1c1e] focus:border-primary focus:ring-0 shadow-sm"
                />
              </div>

              {/* Submit Button - Full Width */}
              <div className="pt-4">
                <Button
                  type="submit"
                  disabled={isSubmitting || !selectedExerciseId || !weight}
                  className="w-full h-12 text-base font-semibold rounded-2xl"
                  style={
                    categoryColors
                      ? {
                          backgroundColor: categoryColors.primary,
                          borderColor: categoryColors.primary,
                        }
                      : undefined
                  }
                >
                  {isSubmitting ? "Logging..." : "Log Exercise"}
                </Button>
              </div>
            </form>
          </div>
          </div>
          {withNavToggle && (
            <div className="exercise-nav-toggle-slot">
              <DialogClose asChild>
                <button
                  type="button"
                  className="exercise-nav-toggle exercise-nav-close"
                  aria-label="Close exercise sheet"
                >
                  <Plus aria-hidden="true" />
                </button>
              </DialogClose>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Sub-modals for adding categories/exercises */}
      <CategoryDialog
        isOpen={isAddCategoryOpen}
        onOpenChange={setIsAddCategoryOpen}
        categories={localCategories}
        onSuccess={handleCategoryAdded}
      />

      <ExerciseDialog
        isOpen={isAddExerciseOpen}
        onOpenChange={setIsAddExerciseOpen}
        categories={localCategories}
        selectedCategoryId={selectedCategoryId}
        onSuccess={handleExerciseAdded}
      />
    </>
  );
};

export default AddExerciseModal;
