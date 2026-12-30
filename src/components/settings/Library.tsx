import { useLast } from "@/hooks/useLast";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { CategoryDialog, ExerciseDialog } from "@/components/ui/shared-dialogs";
import { useAuth } from "@/context/AuthContext";
import { useAppContext } from "@/context/useAppContext";
import { useToast } from "@/hooks/use-toast";
import { deleteRow, getLogs } from "@/lib/app-data";
import { categoryColor } from "@/utils/categoryColors";
import { Lock, Plus, Trash as Trash2 } from "@phosphor-icons/react";
import { useCallback, useEffect, useState } from "react";

export type LibraryKind = "categories" | "exercises";

/** Manage the shared categories and exercises. Tap one to edit it. */
export default function Library({ kind, onClose }: { kind: LibraryKind | null; onClose: () => void }) {
  const { categories, exercises, refreshData } = useAppContext();
  const { user } = useAuth();
  const { toast } = useToast();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  // exercises other people have logged can't be deleted; null until known
  const [shared, setShared] = useState<Set<string> | null>(null);

  const loadShared = useCallback(async () => {
    if (!user) return;
    const { data, error } = await getLogs(user.id, true);
    setShared(error ? null : new Set(data!.map((log) => log.exercise_id!)));
  }, [user]);
  useEffect(() => {
    if (kind) void loadShared();
  }, [kind, loadShared]);

  // what the sheets show while they slide away
  const shownKind = useLast(kind);
  const shownEditing = useLast(editing);
  const isCategories = shownKind === "categories";
  const categoryOf = new Map(categories.map((c) => [c.id, c.name]));
  const items = isCategories
    ? categories.map((c) => {
        const inside = exercises.filter((e) => e.categoryId === c.id);
        return {
          id: c.id,
          name: c.name,
          color: categoryColor(c.name),
          detail: `${inside.length} ${inside.length === 1 ? "exercise" : "exercises"}`,
          deletable: !!shared && inside.every((e) => !shared.has(e.id)),
        };
      })
    : exercises.map((e) => ({
        id: e.id,
        name: e.name,
        color: categoryColor(categoryOf.get(e.categoryId)),
        detail: categoryOf.get(e.categoryId) ?? "Uncategorized",
        deletable: !!shared && !shared.has(e.id),
      }));

  const remove = async (id: string) => {
    const question = isCategories
      ? "Delete this category? This also deletes all exercises in it."
      : "Delete this exercise?";
    if (!window.confirm(question)) return;
    const { error } = await deleteRow(isCategories ? "categories" : "exercises", id);
    if (error) toast({ title: "Couldn't delete", description: error.message, variant: "destructive" });
    else {
      await refreshData();
      toast({ title: "Deleted" });
    }
  };

  const saved = () => {
    setEditing(null);
    void refreshData();
  };
  const category = categories.find((c) => c.id === shownEditing);
  const exercise = exercises.find((e) => e.id === shownEditing);
  const rows = categories.map((c) => ({ ...c, user_id: null, created_at: "", description: c.description ?? null }));

  return (
    <>
      <Dialog open={!!kind} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="app-dialog">
          <DialogTitle>{isCategories ? "Categories" : "Exercises"}</DialogTitle>
          <DialogDescription>Shared with everyone. Tap one to edit it.</DialogDescription>
          <button type="button" className="ember h-12 rounded-2xl flex items-center justify-center gap-2" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" aria-hidden /> New {isCategories ? "category" : "exercise"}
          </button>
          <div className="apple-card divide-y divide-border/60">
            {items.map((item) => (
              <div key={item.id} className="flex items-center pr-1">
                <button type="button" className="flex-1 min-w-0 px-4 py-3 text-left" onClick={() => setEditing(item.id)}>
                  <span className="block truncate font-bold" style={{ color: item.color }}>{item.name}</span>
                  <span className="block text-xs text-muted-foreground">{item.detail}</span>
                </button>
                {item.deletable ? (
                  <button
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    className="h-11 w-11 grid place-items-center rounded-full text-muted-foreground"
                    onClick={() => void remove(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : (
                  shared && (
                    <span className="h-11 w-11 grid place-items-center text-muted-foreground/50" title="Others have logged this">
                      <Lock className="h-4 w-4" aria-label="Can't delete, others have logged this" />
                    </span>
                  )
                )}
              </div>
            ))}
            {!items.length && <p className="p-6 text-center text-muted-foreground">Nothing here yet.</p>}
          </div>
        </DialogContent>
      </Dialog>

      <CategoryDialog
        isOpen={editing !== null && isCategories}
        onOpenChange={(open) => !open && setEditing(null)}
        editingCategory={category && rows.find((r) => r.id === category.id)}
        categories={rows}
        onSuccess={saved}
      />
      <ExerciseDialog
        isOpen={editing !== null && shownKind === "exercises"}
        onOpenChange={(open) => !open && setEditing(null)}
        editingExercise={
          exercise && {
            id: exercise.id,
            name: exercise.name,
            category_id: exercise.categoryId,
            description: exercise.description ?? null,
            user_id: null,
            created_at: "",
          }
        }
        categories={rows}
        onSuccess={saved}
      />
    </>
  );
}
