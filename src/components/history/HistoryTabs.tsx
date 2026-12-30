import { Link, useLocation } from "react-router-dom";

export default function HistoryTabs() {
  const { pathname } = useLocation();
  return (
    <nav aria-label="History sections" className="glass !rounded-full grid grid-cols-2 p-1 text-sm font-bold">
      {[
        ["/history", "Log"],
        ["/pr-records", "Records"],
      ].map(([to, label]) => (
        <Link
          key={to}
          to={to}
          replace
          aria-current={pathname === to ? "page" : undefined}
          className={`h-10 grid place-items-center rounded-full ${
            pathname === to ? "bg-foreground text-background" : "text-muted-foreground"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
