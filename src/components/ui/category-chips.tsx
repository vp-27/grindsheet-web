import SlidingPill from "@/components/ui/sliding-pill";
import type { Category } from "@/types";
import { categoryColor } from "@/utils/categoryColors";

export default function CategoryChips({
  categories,
  selected,
  onSelect,
  allLabel = "All",
}: {
  categories: Category[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  allLabel?: string | null;
}) {
  return (
    <div
      role="group"
      aria-label="Category filter"
      className="relative flex gap-1 overflow-x-auto scrollbar-hide"
    >
      <SlidingPill id="categories" />
      {allLabel && (
        <button
          type="button"
          className="chip chip--all"
          aria-pressed={selected === null}
          onClick={() => onSelect(null)}
        >
          {allLabel}
        </button>
      )}
      {categories.map((category) => (
        <button
          key={category.id}
          type="button"
          className="chip"
          style={{ "--chip": categoryColor(category.name) } as React.CSSProperties}
          aria-pressed={selected === category.id}
          onClick={(e) => {
            onSelect(category.id);
            e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          }}
        >
          {category.name}
        </button>
      ))}
    </div>
  );
}
