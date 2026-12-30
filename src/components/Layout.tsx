import SlidingPill from "@/components/ui/sliding-pill";
import AddExerciseModal from "@/components/log/AddExerciseModal";
import { useAuth } from "@/context/AuthContext";
import { useAppContext } from "@/context/useAppContext";
import { useCommunityData } from "@/hooks/useCommunityData";
import { useTournamentRanking } from "@/hooks/useTournamentRanking";
import { cn } from "@/lib/utils";
import { ClockCounterClockwise, Crown, GearSix, House, Medal, Trophy } from "@phosphor-icons/react";
import React, { useLayoutEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
  /** tints the title and the ambient light, when a category is in view */
  categoryColor?: string | null;
  headerActions?: React.ReactNode;
  /** lets a page open the log sheet, preselecting its exercise */
  logSheet?: { exerciseId?: string; open: boolean; onOpenChange: (open: boolean) => void };
}

const TABS = [
  { to: "/", label: "Home", icon: House, also: [] as string[] },
  { to: "/tournament", label: "Compete", icon: Trophy, also: ["/pr-records"] },
  null,
  { to: "/history", label: "History", icon: ClockCounterClockwise, also: [] },
  { to: "/settings", label: "Settings", icon: GearSix, also: [] },
];

const MEDALS = [
  [Crown, "#f5b301"],
  [Medal, "#a8adb8"],
  [Medal, "#c0763a"],
] as const;

/** Where you stand this week: a crown or medal on the podium, otherwise your number. */
function Placement({ rank }: { rank: number }) {
  const podium = MEDALS[rank - 1];
  const Icon = podium?.[0];
  return (
    <span className="dock-rank" style={podium && { color: podium[1] }}>
      <span className="sr-only">Placed </span>
      {Icon ? <Icon className="h-3.5 w-3.5" weight="fill" aria-hidden /> : null}
      <span className={Icon ? "sr-only" : undefined}>#{rank}</span>
    </span>
  );
}

export default function Layout({ children, title, categoryColor, headerActions, logSheet }: LayoutProps) {
  const { isDemo, signOut } = useAuth();
  const { error, refreshData } = useAppContext();
  const community = useCommunityData();
  const { rank } = useTournamentRanking();
  const { pathname } = useLocation();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = logSheet?.open || internalOpen;
  // The background glow lives outside the page, so it can blend between colours
  useLayoutEffect(() => {
    const root = document.documentElement.style;
    if (categoryColor) root.setProperty("--ambient", categoryColor);
    return () => {
      root.removeProperty("--ambient");
    };
  }, [categoryColor]);
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    logSheet?.onOpenChange(next);
  };

  return (
    <div className="app-shell text-foreground flex flex-col">
      {isDemo && (
        <div className="demo-banner">
          <div>
            <strong>Demo mode</strong>
            <span>Sample data · changes stay on this device</span>
          </div>
          <button type="button" onClick={() => void signOut()}>
            Exit demo
          </button>
        </div>
      )}
      {(error || community.error) && (
        <div className="app-error" role="alert">
          <p>
            Couldn’t load {error ? "your workouts" : "competition data"}. Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => {
              void refreshData();
              void community.refetch();
            }}
          >
            Try again
          </button>
        </div>
      )}
      <header className="app-header px-4 pb-2 w-full max-w-lg mx-auto flex items-center justify-between gap-3">
        {title && (
          <h1 className="page-title min-w-0" style={categoryColor ? { color: categoryColor } : undefined}>
            {title}
          </h1>
        )}
        {headerActions}
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto py-2 px-4 page-container">{children}</main>

      <div className="app-bottom-nav sticky bottom-0 z-40 w-full max-w-lg mx-auto px-3 pointer-events-none">
        <nav aria-label="Main navigation" className="dock pointer-events-auto">
          <SlidingPill id="dock" className="sliding-pill--glass" />
          {TABS.map((tab) => {
            if (!tab)
              return (
                <div key="log" className="grid place-items-center">
                  <AddExerciseModal
                    isOpen={open}
                    onOpenChange={setOpen}
                    preselectedExerciseId={logSheet?.exerciseId}
                    withNavToggle
                  />
                </div>
              );
            const active = pathname === tab.to || tab.also.includes(pathname);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-current={active ? "page" : undefined}
                className={cn("dock-tab", active && "dock-tab--active")}
              >
                <span className="relative">
                  <Icon className="h-6 w-6" weight={active ? "fill" : "bold"} aria-hidden />
                  {tab.to === "/tournament" && !!rank && <Placement rank={rank} />}
                </span>
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
