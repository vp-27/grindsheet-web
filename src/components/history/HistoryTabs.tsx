import SlidingPill from "@/components/ui/sliding-pill";
import { Link, useLocation } from "react-router-dom";

export default function HistoryTabs() {
  const { pathname } = useLocation();
  return (
    <nav aria-label="History sections" className="glass !rounded-full relative grid grid-cols-2 p-1 text-sm font-bold">
      <SlidingPill id="history-tabs" className="sliding-pill--solid" />
      {[
        ["/history", "Log"],
        ["/pr-records", "Records"],
      ].map(([to, label]) => (
        <Link
          key={to}
          to={to}
          replace
          aria-current={pathname === to ? "page" : undefined}
          className={`relative h-10 grid place-items-center rounded-full transition-colors ${
            pathname === to ? "text-background" : "text-muted-foreground"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
