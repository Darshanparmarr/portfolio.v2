import { useEffect, useRef } from "react";
import { gsap, finePointer, prefersReducedMotion } from "../lib/gsap";
import "./Cursor.css";

/**
 * Decorative cursor follower. The real system pointer always stays visible;
 * this adds a soft trailing ring that grows over interactive elements and,
 * for [data-cursor-text], a small label pill (e.g. "View" on projects).
 * Desktop pointers only; disabled for reduced motion.
 */
export default function Cursor() {
  const ring = useRef(null);
  const label = useRef(null);

  useEffect(() => {
    if (!finePointer || prefersReducedMotion) return;
    const r = ring.current;
    const l = label.current;

    gsap.set([r, l], { xPercent: -50, yPercent: -50, autoAlpha: 0 });
    gsap.set(l, { scale: 0.6 });

    const xR = gsap.quickTo(r, "x", { duration: 0.45, ease: "power3" });
    const yR = gsap.quickTo(r, "y", { duration: 0.45, ease: "power3" });
    const xL = gsap.quickTo(l, "x", { duration: 0.25, ease: "power3" });
    const yL = gsap.quickTo(l, "y", { duration: 0.25, ease: "power3" });

    let shown = false;
    let labelOn = false;
    const show = () => {
      if (shown) return;
      shown = true;
      gsap.to(r, { autoAlpha: 1, duration: 0.25, overwrite: "auto" });
    };
    const hide = () => {
      shown = false; // so the next movement brings it back
      gsap.to([r, l], { autoAlpha: 0, duration: 0.2, overwrite: "auto" });
      labelOn = false;
    };

    let px = -1;
    let py = -1;
    const move = (e) => {
      show();
      px = e.clientX; py = e.clientY;
      xR(px); yR(py);
      xL(px + 18); yL(py + 22);
    };

    const retarget = (target) => {
      if (!target || !target.closest) return;
      const txt = target.closest("[data-cursor-text]");
      const hot = target.closest('a, button, [data-cursor="hover"], input, textarea, select');
      r.classList.toggle("is-hot", !!hot);
      if (txt) {
        l.textContent = txt.getAttribute("data-cursor-text");
        if (!labelOn) {
          labelOn = true;
          gsap.to(l, { autoAlpha: 1, scale: 1, duration: 0.3, ease: "back.out(2)", overwrite: "auto" });
        }
      } else if (labelOn) {
        labelOn = false;
        gsap.to(l, { autoAlpha: 0, scale: 0.6, duration: 0.2, overwrite: "auto" });
      }
    };

    const over = (e) => retarget(e.target);

    // The page can scroll under a still pointer without any mouseover, so
    // re-read what's beneath it after scrolling (keeps "View" etc. honest).
    let raf = 0;
    const onScroll = () => {
      if (raf || px < 0) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        retarget(document.elementFromPoint(px, py) || document.body);
      });
    };

    const down = () => r.classList.add("is-down");
    const up = () => r.classList.remove("is-down");
    const outOfWindow = (e) => { if (!e.relatedTarget) hide(); };

    window.addEventListener("mousemove", move, { passive: true });
    window.addEventListener("mouseover", over, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", outOfWindow);
    window.addEventListener("blur", hide);
    window.addEventListener("mousedown", down);
    window.addEventListener("mouseup", up);

    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseover", over);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      document.removeEventListener("mouseout", outOfWindow);
      window.removeEventListener("blur", hide);
      window.removeEventListener("mousedown", down);
      window.removeEventListener("mouseup", up);
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true" />
      <span ref={label} className="cursor-label" aria-hidden="true" />
    </>
  );
}
