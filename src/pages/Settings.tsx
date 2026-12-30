import Layout from "@/components/Layout";
import Library, { type LibraryKind } from "@/components/settings/Library";
import ProfileHeader from "@/components/settings/ProfileHeader";
import Segmented from "@/components/settings/Segmented";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useAppContext } from "@/context/useAppContext";
import { useToast } from "@/hooks/use-toast";
import { setWeightUnit, useWeightUnit } from "@/hooks/useWeightUnit";
import { createDemoData, writeDemoData } from "@/lib/demo-store";
import { computeStrengthTrend, liftHistories } from "@/lib/strength-trend";
import { CaretRight as ChevronRight, Barbell as Dumbbell, Folder, SignOut as LogOut, ArrowCounterClockwise as RotateCcw } from "@phosphor-icons/react";
import { useMemo, useState } from "react";

export default function Settings() {
  const { signOut, isDemo } = useAuth();
  const { categories, exercises, exerciseLogs } = useAppContext();
  const { theme, setTheme } = useTheme();
  const unit = useWeightUnit();
  const { toast } = useToast();
  const [library, setLibrary] = useState<LibraryKind | null>(null);

  const stats = useMemo(
    () => [
      ["Lifts tracked", new Set(exerciseLogs.map((l) => l.exerciseId)).size],
      ["Total logs", exerciseLogs.length],
      ["PRs set", computeStrengthTrend(liftHistories(exerciseLogs, exercises)).personalRecords],
    ],
    [exerciseLogs, exercises],
  );

  const resetDemo = () => {
    if (!window.confirm("Reset the demo? This replaces your local demo edits with fresh sample data.")) return;
    try {
      writeDemoData(createDemoData());
    } catch {
      toast({ title: "Couldn't reset the demo", description: "Check that browser storage is available.", variant: "destructive" });
    }
  };

  const row = "w-full flex items-center gap-3 px-4 py-3.5 text-left font-semibold";

  return (
    <Layout title="Settings">
      <div className="flex flex-col gap-5 pb-6">
        <ProfileHeader />

        <div className="grid grid-cols-3 divide-x divide-border/60 text-center">
          {stats.map(([label, value]) => (
            <div key={label}>
              <p className="numeral text-3xl font-extrabold">{value}</p>
              <p className="text-xs font-bold text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>

        <section className="space-y-1.5">
          <h2 className="px-4 text-xs font-bold text-muted-foreground">Preferences</h2>
          <div className="apple-card divide-y divide-border/60">
            <Segmented
              id="theme"
              label="Appearance"
              value={theme}
              options={[["light", "Light"], ["dark", "Dark"], ["system", "Auto"]] as const}
              onChange={setTheme}
            />
            <Segmented
              id="unit"
              label="Weight unit"
              value={unit}
              options={[["lbs", "lbs"], ["kg", "kg"]] as const}
              onChange={setWeightUnit}
            />
          </div>
        </section>

        <section className="space-y-1.5">
          <h2 className="px-4 text-xs font-bold text-muted-foreground">Library</h2>
          <div className="apple-card divide-y divide-border/60">
            {(
              [
                ["categories", "Categories", Folder, categories.length],
                ["exercises", "Exercises", Dumbbell, exercises.length],
              ] as const
            ).map(([kind, label, Icon, count]) => (
              <button key={kind} type="button" className={row} onClick={() => setLibrary(kind)}>
                <Icon className="h-5 w-5 text-primary" aria-hidden />
                <span className="flex-1">{label}</span>
                <span className="numeral text-muted-foreground">{count}</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
              </button>
            ))}
          </div>
        </section>

        <div className="apple-card divide-y divide-border/60">
          {isDemo && (
            <button type="button" className={row} onClick={resetDemo}>
              <RotateCcw className="h-5 w-5 text-primary" aria-hidden />
              Reset demo data
            </button>
          )}
          <button
            type="button"
            className={`${row} text-red-500`}
            onClick={async () => {
              // signOut moves to the sign-in screen itself
              const { error } = await signOut();
              if (error) toast({ title: "Couldn't sign out", description: error.message, variant: "destructive" });
            }}
          >
            <LogOut className="h-5 w-5" aria-hidden />
            {isDemo ? "Exit demo" : "Sign out"}
          </button>
        </div>
      </div>
      <Library kind={library} onClose={() => setLibrary(null)} />
    </Layout>
  );
}
