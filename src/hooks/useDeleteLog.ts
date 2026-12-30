import { useAppContext } from "@/context/useAppContext";
import { useToast } from "@/hooks/use-toast";

/** Asks first. Resolves true when the log is gone. */
export function useDeleteLog() {
  const { deleteExerciseLog } = useAppContext();
  const { toast } = useToast();
  return async (id: string) => {
    if (!window.confirm("Delete this log? This can't be undone.")) return false;
    try {
      await deleteExerciseLog(id);
      toast({ title: "Log deleted" });
      return true;
    } catch (error) {
      toast({
        title: "Couldn't delete the log",
        description: error instanceof Error ? error.message : undefined,
        variant: "destructive",
      });
      return false;
    }
  };
}
