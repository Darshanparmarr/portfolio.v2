/* =========================================================================
   Pointer interactions shared across sections. Both hooks are no-ops on
   touch devices and when the user prefers reduced motion.
   ========================================================================= */
import { useEffect } from "react";
import { gsap, prefersReducedMotion, finePointer } from "./gsap";

const enabled = () => finePointer && !prefersReducedMotion;

/**
 * Magnetic pull: the element drifts toward the cursor while hovered and
 * springs back on leave. `strength` is the fraction of the offset applied.
 */
export function useMagnetic(ref, strength = 0.3) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled()) return;

    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });

    const move = (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)" });
    };

    el.addEventListener("mousemove", move);
    el.addEventListener("mouseleave", leave);
    return () => {
      el.removeEventListener("mousemove", move);
      el.removeEventListener("mouseleave", leave);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, [ref, strength]);
}

/**
 * 3D tilt toward the cursor. Also writes --mx / --my (0–100%) on the element
 * so CSS can position a light sheen under the pointer.
 */
export function useTilt(ref, { max = 8, perspective = 1100 } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled()) return;

    gsap.set(el, { transformPerspective: perspective });
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.7, ease: "power3" });
    const ry = gsap.quickTo(el, "rotationY", { duration: 0.7, ease: "power3" });

    const move = (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      ry((px - 0.5) * 2 * max);
      rx(-(py - 0.5) * 2 * max);
      el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    };
    const leave = () => {
      rx(0);
      ry(0);
    };

    el.addEventListener("mousemove", move);
    el.addEventListener("mouseleave", leave);
    return () => {
      el.removeEventListener("mousemove", move);
      el.removeEventListener("mouseleave", leave);
    };
  }, [ref, max, perspective]);
}
