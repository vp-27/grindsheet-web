import { useLayoutEffect, useRef } from "react";

// Pages remount the tab bar on navigation, so remember where each pill was.
const memory = new Map<string, string>();
const ACTIVE = '[aria-pressed="true"], [aria-current="page"]';

/**
 * The highlight that slides to whichever sibling is pressed or current.
 * Put it first inside a positioned container.
 */
export default function SlidingPill({ id, className = "" }: { id: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const pill = ref.current!;
    const container = pill.parentElement!;
    const move = () => {
      const active = container.querySelector<HTMLElement>(`:scope > :is(${ACTIVE})`);
      if (!active) {
        pill.style.opacity = "0";
        memory.delete(id);
        return;
      }
      const next = `opacity:1;width:${active.offsetWidth}px;height:${active.offsetHeight}px;transform:translate(${active.offsetLeft}px,${active.offsetTop}px);--pill:${active.style.getPropertyValue("--chip") || "initial"}`;
      const previous = memory.get(id);
      if (!pill.style.width && previous) {
        // start where it was, without animating, then slide
        pill.style.cssText = `${previous};transition:none`;
        void pill.offsetWidth;
      }
      pill.style.cssText = next + (pill.style.width || previous ? "" : ";transition:none");
      memory.set(id, next);
    };
    move();
    const observer = new ResizeObserver(move);
    observer.observe(container);
    return () => observer.disconnect();
  });

  return <span ref={ref} aria-hidden className={`sliding-pill ${className}`} />;
}
