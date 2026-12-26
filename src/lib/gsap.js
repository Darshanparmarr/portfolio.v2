/* Central GSAP entry — register plugins once, re-export everywhere. */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* Honor reduced-motion: components can check this before building timelines. */
export const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* True for a mouse / trackpad. Pointer-driven effects (tilt, magnetic,
   parallax) are skipped on touch so mobile stays light and predictable. */
export const finePointer =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export { gsap, ScrollTrigger };
