/* Central GSAP entry — register plugins once, re-export everywhere. */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* True for a mouse / trackpad. Pointer-driven effects (tilt, magnetic,
   parallax) are skipped on touch so mobile stays light and predictable. */
export const finePointer =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/* Reduced motion is honoured on desktop / laptop only. Many phones report
   "reduce" whenever battery saver or "Remove animations" is on, which would
   strip the whole experience on mobile, so touch devices keep the animations
   (the matching CSS rules are scoped the same way). Components check this
   before building timelines. */
export const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  finePointer;

// Ignore mobile address-bar show/hide resizes so scroll triggers don't jump.
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger };
