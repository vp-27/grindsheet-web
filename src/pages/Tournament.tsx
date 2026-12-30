import Breakdown, { type RuleSection } from "@/components/compete/Breakdown";
import Records from "@/components/compete/Records";
import Rulebook from "@/components/compete/Rulebook";
import Layout from "@/components/Layout";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { useAppContext } from "@/context/useAppContext";
import { useCommunityData } from "@/hooks/useCommunityData";
import { roast } from "@/lib/roasts";
import type { Tournament, TournamentParticipant } from "@/types";
import {
  generateCurrentTournament,
  generateTournamentHistory,
  getTournamentCountdown,
} from "@/utils/tournamentUtils";
import { format } from "date-fns";
import { BookOpen, CaretDown as ChevronDown, Crown, Fire as Flame } from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";

const MEDALS = ["#f5b301", "#a8adb8", "#c0763a"];
const weekLabel = (t: Tournament) => format(new Date(t.weekStart), "MMM d");

export default function TournamentPage() {
  const { profile } = useAuth();
  const { categories, exercises } = useAppContext();
  const community = useCommunityData();
  const { users, logs } = community.data;
  const [weekId, setWeekId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [rule, setRule] = useState<{ section?: RuleSection; item?: string } | null>(null);
  const [, setTick] = useState(0);

  const { current, history } = useMemo(() => {
    if (!users.length || !exercises.length || !categories.length) return { current: null, history: [] };
    return {
      current: generateCurrentTournament(users, logs, exercises, categories),
      history: generateTournamentHistory(users, logs, exercises, categories, 4),
    };
  }, [users, logs, exercises, categories]);
  const selected = history.find((t) => t.id === weekId) ?? current;

  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(timer);
  }, []);

  // newest first, one entry per week
  const weeks = useMemo(
    () =>
      [...new Map([...(current ? [current] : []), ...history].map((t) => [t.id, t])).values()].sort(
        (a, b) => new Date(b.weekStart).getTime() - new Date(a.weekStart).getTime(),
      ),
    [current, history],
  );
  /** consecutive weekly wins ending with the selected week */
  const winStreak = (userId: string) => {
    let streak = 0;
    for (const week of weeks.slice(weeks.findIndex((t) => t.id === selected?.id))) {
      if (week.participants.find((p) => p.rank === 1)?.userId !== userId) break;
      streak++;
    }
    return streak;
  };

  const people = selected ? [...selected.participants].sort((a, b) => b.totalPoints - a.totalPoints) : [];
  const me = people.find((p) => p.userId === profile?.id);
  const myRank = me ? people.indexOf(me) + 1 : 0;
  const top = people[0]?.totalPoints || 1;
  const countdown = selected ? getTournamentCountdown(selected.weekEnd) : null;
  const banter =
    selected && me
      ? roast({
          week: selected.id,
          rank: myRank,
          total: people.length,
          points: me.totalPoints,
          leader: people[0].user.name || "first place",
          closeRace: people.filter((p) => p.totalPoints > 0 && people[0].totalPoints - p.totalPoints <= 20).length > 1,
        })
      : "Log a workout to get points.";

  const row = (participant: TournamentParticipant, index: number) => {
    const open = expanded === participant.userId;
    const streak = index === 0 ? winStreak(participant.userId) : 0;
    const mine = participant.userId === profile?.id;
    return (
      <div key={participant.userId}>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setExpanded(open ? null : participant.userId)}
          className={`w-full flex items-center gap-3 px-4 py-3 text-left ${mine ? "bg-primary/10" : ""}`}
        >
          <span className="numeral w-5 text-center text-lg font-extrabold" style={{ color: MEDALS[index] }}>
            {index + 1}
          </span>
          <Avatar className="h-9 w-9">
            <AvatarImage src={participant.user.avatarUrl} alt="" />
            <AvatarFallback className="bg-muted text-xs font-bold">
              {participant.user.name?.substring(0, 2).toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <span className="flex-1 min-w-0">
            <span className="flex items-center gap-1.5 font-bold">
              <span className="truncate">{mine ? "You" : participant.user.name}</span>
              {index === 0 && participant.totalPoints > 0 && <Crown weight="fill" className="h-4 w-4 shrink-0 text-amber-500" aria-label="Leader" />}
              {streak >= 2 && (
                <span className="flex shrink-0 items-center text-xs text-primary">
                  <Flame weight="fill" className="h-3.5 w-3.5" aria-hidden />
                  {streak} wks
                </span>
              )}
            </span>
            <span className="block h-1.5 mt-1.5 rounded-full bg-muted">
              <span
                className="block h-full rounded-full transition-[width] duration-700"
                style={{ width: `${(participant.totalPoints / top) * 100}%`, background: mine ? "#ff6b35" : "hsl(var(--muted-foreground))" }}
              />
            </span>
          </span>
          <span className="w-14 text-right">
            <span className="numeral block text-xl font-extrabold">{participant.totalPoints}</span>
            <span className="block text-[10px] font-bold text-muted-foreground">
              pts · {participant.workoutDays.length}d
            </span>
          </span>
        </button>
        {open && (
          <div className="unroll">
            <div>
              <Breakdown participant={participant} onRule={(section, item) => setRule({ section, item })} />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <Layout
      title="Compete"
      headerActions={
        <button type="button" className="header-pill text-sm" onClick={() => setRule({})}>
          <BookOpen className="h-4 w-4" aria-hidden /> Rules
        </button>
      }
    >
      <div className="flex flex-col gap-4 pb-6">
        {community.isLoading ? (
          <p role="status" className="text-center text-muted-foreground py-16">Loading standings…</p>
        ) : (
          selected && (
            <>
              <section aria-label="Your standing" className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <p className="numeral text-6xl font-extrabold leading-none">
                    {myRank ? `#${myRank}` : "–"}
                    <span className="text-base text-muted-foreground ml-2">
                      {me ? `${me.totalPoints} pts` : ""}
                    </span>
                  </p>
                  <DropdownMenu>
                    <DropdownMenuTrigger className="header-pill text-sm">
                      {selected.id === current?.id ? "This week" : weekLabel(selected)}
                      <ChevronDown className="h-4 w-4" aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="rounded-2xl">
                      {weeks.map((week) => (
                        <DropdownMenuItem key={week.id} onSelect={() => setWeekId(week.id)} className="rounded-xl">
                          {week.id === current?.id ? "This week" : weekLabel(week)}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <p className="text-xl font-bold leading-snug">{banter}</p>
                {countdown && countdown.urgency !== "ended" && (
                  <p className={`text-sm font-semibold ${countdown.urgency === "critical" ? "text-red-500" : "text-muted-foreground"}`}>
                    {countdown.text} left
                  </p>
                )}
              </section>

              <div key={selected.id} className="swap apple-card divide-y divide-border/60">
                {people.map(row)}
                {!people.length && <p className="p-8 text-center text-muted-foreground">No participants yet.</p>}
              </div>
            </>
          )
        )}
        <Records logs={logs} users={users} myId={profile?.id} />
      </div>
      <Rulebook isOpen={!!rule} onClose={() => setRule(null)} initialSection={rule?.section} highlightItem={rule?.item} />
    </Layout>
  );
}
