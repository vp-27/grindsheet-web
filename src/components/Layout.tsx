import SlidingPill from "@/components/ui/sliding-pill";
import AddExerciseModal from "@/components/log/AddExerciseModal";
import { useAuth } from "@/context/AuthContext";
import { useAppContext } from "@/context/useAppContext";
import { useCommunityData } from "@/hooks/useCommunityData";
import { useTournamentRanking } from "@/hooks/useTournamentRanking";
import { cn } from "@/lib/utils";
import {
  ClockIcon as ClockOutline,
  Cog6ToothIcon as CogOutline,
  HomeIcon as HomeOutline,
  TrophyIcon as TrophyOutline,
} from "@heroicons/react/24/outline";
import {
  ClockIcon,
  Cog6ToothIcon,
  HomeIcon,
  TrophyIcon,
} from "@heroicons/react/24/solid";
import React, { useState } from "react";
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
  { to: "/", label: "Home", outline: HomeOutline, solid: HomeIcon, also: [] as string[] },
  { to: "/tournament", label: "Compete", outline: TrophyOutline, solid: TrophyIcon, also: [] },
  null,
  { to: "/history", label: "History", outline: ClockOutline, solid: ClockIcon, also: ["/pr-records"] },
  { to: "/settings", label: "Settings", outline: CogOutline, solid: Cog6ToothIcon, also: [] },
];

export default function Layout({ children, title, categoryColor, headerActions, logSheet }: LayoutProps) {
  const { isDemo, signOut } = useAuth();
  const { error, refreshData } = useAppContext();
  const community = useCommunityData();
  const { rank } = useTournamentRanking();
  const { pathname } = useLocation();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = logSheet?.open || internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    logSheet?.onOpenChange(next);
  };

  return (
    <div
      className="app-shell bg-background text-foreground flex flex-col"
      style={categoryColor ? ({ "--ambient": categoryColor } as React.CSSProperties) : undefined}
    >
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
            const Icon = active ? tab.solid : tab.outline;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-current={active ? "page" : undefined}
                className={cn("dock-tab", active && "dock-tab--active")}
              >
                <span className="relative">
                  <Icon className="h-6 w-6" aria-hidden />
                  {tab.to === "/tournament" && !!rank && (
                    <span className="dock-rank">{rank}</span>
                  )}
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
