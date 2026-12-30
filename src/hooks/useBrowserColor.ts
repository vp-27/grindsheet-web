import { useLayoutEffect } from "react";

/**
 * Sets the glow colour for the page. iOS 26 takes its status bar colour from the
 * page background (see glass.css); older browsers read theme-color, set here.
 */
export function useBrowserColor(color?: string | null) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (color) root.style.setProperty("--ambient", color);
    const tint = color ?? "#ff6b35";
    const paint = () => {
      const isDark = root.classList.contains("dark");
      const base = isDark ? [9, 8, 7] : [247, 245, 243];
      const mixed = base.map((b, i) => {
        const c = parseInt(tint.slice(1 + i * 2, 3 + i * 2), 16);
        return Math.round(b + (c - b) * (isDark ? 0.2 : 0.14));
      });
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", `rgb(${mixed.join(", ")})`);
    };
    paint();
    // the light/dark switch only toggles a class
    const observer = new MutationObserver(paint);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => {
      observer.disconnect();
      root.style.removeProperty("--ambient");
    };
  }, [color]);
}
