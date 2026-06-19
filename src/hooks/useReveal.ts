import { useEffect, useRef } from "react";

/**
 * Scroll-triggered reveal, in the avianna.ai style: elements fade + rise into
 * view once. Uses IntersectionObserver (rootMargin shifts the trigger point up
 * so reveals fire slightly before fully on-screen). Respects reduced motion by
 * deferring to the CSS `@media (prefers-reduced-motion)` rule that disables the
 * transform; here we simply add `in-view` immediately when motion is reduced.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (reduce || typeof IntersectionObserver === "undefined") {
      el.classList.add("in-view");
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            obs.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -8% 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return ref;
}
