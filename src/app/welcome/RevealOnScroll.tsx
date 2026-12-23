"use client";

import { useEffect } from "react";

/**
 * Plays the landing page's load-in animations.
 *
 * Any element with a `data-reveal` attribute starts hidden (see globals.css) and gets the
 * `is-visible` class the first time it scrolls into view. Elements already on screen when the
 * page loads or refreshes animate immediately. Set `--reveal-delay` on an element to stagger it.
 */
export default function RevealOnScroll() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target); // animate once
        }
      },
      // No negative bottom margin: elements flush with the page bottom (the footer's pixel
      // strip) could never cross it, so they'd stay hidden forever.
      { threshold: 0.12 }
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return null;
}
