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
      gsap.to(r, { autoAlpha: 1, duration: 0.25 });
    };
    const hide = () => {
      shown = false; // so the next movement brings it back
      gsap.to([r, l], { autoAlpha: 0, duration: 0.2 });
      labelOn = false;
    };

    const move = (e) => {
      show();
      xR(e.clientX); yR(e.clientY);
      xL(e.clientX + 18); yL(e.clientY + 22);
    };

    const over = (e) => {
      const target = e.target.closest ? e.target : null;
      if (!target) return;
      const txt = target.closest("[data-cursor-text]");
      const hot = target.closest('a, button, [data-cursor="hover"], input, textarea, select');
      r.classList.toggle("is-hot", !!hot);
      if (txt) {
        l.textContent = txt.getAttribute("data-cursor-text");
        if (!labelOn) {
          labelOn = true;
          gsap.to(l, { autoAlpha: 1, scale: 1, duration: 0.3, ease: "back.out(2)" });
        }
      } else if (labelOn) {
        labelOn = false;
        gsap.to(l, { autoAlpha: 0, scale: 0.6, duration: 0.2 });
      }
    };

    const down = () => r.classList.add("is-down");
    const up = () => r.classList.remove("is-down");
    const outOfWindow = (e) => { if (!e.relatedTarget) hide(); };

    window.addEventListener("mousemove", move, { passive: true });
    window.addEventListener("mouseover", over, { passive: true });
    document.addEventListener("mouseout", outOfWindow);
    window.addEventListener("blur", hide);
    window.addEventListener("mousedown", down);
    window.addEventListener("mouseup", up);

    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseover", over);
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
