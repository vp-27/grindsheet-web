import CategoryChips from "@/components/ui/category-chips";
import type { Category } from "@/types";
import { MagnifyingGlass as Search, X } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

/** Category chips with a search button that expands over them. */
export default function FilterBar({
  categories,
  categoryId,
  onCategory,
  query,
  onQuery,
}: {
  categories: Category[];
  categoryId: string | null;
  onCategory: (id: string | null) => void;
  query: string | null;
  onQuery: (query: string | null) => void;
}) {
  const marker = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [stuck, setStuck] = useState(false);
  const searching = query !== null;

  useEffect(() => {
    // the row pins a little below the top edge
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 60),
      { rootMargin: "-12px 0px 0px 0px" },
    );
    observer.observe(marker.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={marker} aria-hidden className="h-px -mb-3" />
      <div className="sticky-filter" data-stuck={stuck} data-searching={searching}>
        <div className="filter-chips" {...(searching ? { inert: "" } : {})}>
          <CategoryChips categories={categories} selected={categoryId} onSelect={onCategory} />
        </div>
        <div className="filter-search">
          <button
            type="button"
            aria-label="Open search"
            className="h-11 w-11 shrink-0 grid place-items-center"
            onClick={() => {
              onQuery(query ?? "");
              // focus inside the tap, or iOS won't open the keyboard
              input.current?.focus({ preventScroll: true });
            }}
          >
            <Search className="h-4 w-4" aria-hidden />
          </button>
          <input
            ref={input}
            aria-label="Search exercises"
            tabIndex={searching ? 0 : -1}
            value={query ?? ""}
            onChange={(e) => onQuery(e.target.value)}
            placeholder="Search exercises"
            className="flex-1 min-w-0 bg-transparent text-base outline-none"
          />
          {searching && (
            <button
              type="button"
              aria-label="Close search"
              className="h-11 w-11 shrink-0 grid place-items-center text-muted-foreground"
              onClick={() => {
                input.current?.blur();
                onQuery(null);
              }}
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>
      </div>
    </>
  );
}
