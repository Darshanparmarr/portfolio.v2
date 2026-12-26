import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap, prefersReducedMotion, finePointer } from "../../lib/gsap";
import { scrollTo } from "../../lib/SmoothScroll";
import { track } from "../../lib/analytics";
import { useMagnetic } from "../../lib/interactions";
import { site, socials } from "../../data/site";
import Picture from "../Picture";
import "./Hero.css";

const heroSocials = socials.filter((s) => s.label !== "Portfolio");

export default function Hero({ ready }) {
  const root = useRef(null);
  const role = useRef(null);
  const stage = useRef(null);
  const tilt = useRef(null);
  const primaryRef = useRef(null);
  const secondaryRef = useRef(null);

  useMagnetic(primaryRef, 0.3);
  useMagnetic(secondaryRef, 0.3);

  // Intro reveal. The timeline is built (paused) before the first paint, so
  // the hidden start state is already in place while the preloader covers
  // the page — no flash of the finished hero before it animates in. It plays
  // as soon as the preloader starts lifting. Tweens animate FROM hidden, so
  // with reduced motion (no timeline) the hero simply shows.
  const intro = useRef(null);
  useLayoutEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ paused: true, defaults: { ease: "power4.out" } });
      tl.from(".hero__line-inner", { yPercent: 115, duration: 1.15, stagger: 0.12 })
        .from(
          ".portrait__intro",
          { autoAlpha: 0, y: 80, rotationX: 22, scale: 0.9, duration: 1.5, ease: "expo.out", transformPerspective: 1200 },
          0.1
        )
        .from(".hero__fade", { autoAlpha: 0, y: 22, duration: 0.8, stagger: 0.08 }, 0.35)
        .from(".hero__cue", { autoAlpha: 0, y: 16, duration: 0.6 }, "-=0.4");
      intro.current = tl;
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (ready && intro.current) intro.current.play();
  }, [ready]);

  // Scroll parallax — copy drifts up & fades, portrait trails behind.
  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      const st = { trigger: root.current, start: "top top", end: "bottom top", scrub: true };
      gsap.to(".hero__copy", { yPercent: -14, autoAlpha: 0.2, ease: "none", scrollTrigger: st });
      gsap.to(".portrait", { yPercent: 10, ease: "none", scrollTrigger: st });
      gsap.to(".hero__aurora", { yPercent: 30, ease: "none", scrollTrigger: st });
    }, root);
    return () => ctx.revert();
  }, []);

  // Mouse-responsive depth: the portrait tilts toward the cursor, the light
  // sheen follows it and the background light drifts the opposite way.
  useEffect(() => {
    if (prefersReducedMotion || !finePointer) return;
    const section = root.current;
    const t = tilt.current;
    const s = stage.current;
    if (!section || !t || !s) return;

    const rx = gsap.quickTo(t, "rotationX", { duration: 1, ease: "power3" });
    const ry = gsap.quickTo(t, "rotationY", { duration: 1, ease: "power3" });
    const bx = gsap.quickTo(".hero__aurora", "x", { duration: 1.6, ease: "power3" });
    const by = gsap.quickTo(".hero__aurora", "y", { duration: 1.6, ease: "power3" });

    const move = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      ry(nx * 12);
      rx(-ny * 9);
      bx(-nx * 40);
      by(-ny * 30);
      const r = s.getBoundingClientRect();
      s.style.setProperty("--mx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
      s.style.setProperty("--my", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    };
    const leave = () => { rx(0); ry(0); bx(0); by(0); };

    section.addEventListener("mousemove", move);
    section.addEventListener("mouseleave", leave);
    return () => {
      section.removeEventListener("mousemove", move);
      section.removeEventListener("mouseleave", leave);
    };
  }, []);

  // Rotating role (always on its own line → no layout reflow)
  useEffect(() => {
    if (prefersReducedMotion || !role.current) return;
    let i = 0;
    const el = role.current;
    const id = setInterval(() => {
      i = (i + 1) % site.roles.length;
      gsap.to(el, {
        autoAlpha: 0, y: -10, duration: 0.3, ease: "power2.in",
        onComplete: () => {
          el.textContent = site.roles[i];
          gsap.fromTo(el, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: "power3.out" });
        },
      });
    }, 2800);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="hero" id="home" ref={root}>
      <div className="hero__bg" aria-hidden="true">
        <div className="hero__aurora">
          <span className="hero__blob hero__blob--warm" />
          <span className="hero__blob hero__blob--cool" />
        </div>
        <div className="hero__grid-lines" />
      </div>

      <div className="hero__inner container">
        {site.available && (
          <p className="hero__status hero__fade">
            <i className="pulse-dot" aria-hidden="true" />
            {site.availabilityNote}
          </p>
        )}

        <div className="hero__copy">
          <h1 className="hero__title">
            {[site.firstName, site.lastName].map((line, i) => (
              <span className="hero__line" key={i}>
                <span className="hero__line-inner">
                  {line}
                  {i === 1 && <em className="hero__dot">.</em>}
                </span>
              </span>
            ))}
          </h1>

          <p className="hero__lead">
            <span className="hero__line">
              <span className="hero__line-inner">
                <span className="hero__lead-a">— a </span>
                <span className="hero__role" ref={role}>{site.roles[0]}</span>
              </span>
            </span>
          </p>

          <div className="hero__ctas hero__fade">
            <span className="magnetic" ref={primaryRef}>
              <a
                className="btn btn--solid"
                href="#work"
                onClick={(e) => { e.preventDefault(); scrollTo("#work"); }}
                data-cursor="hover"
              >
                View work <span className="btn__icon" aria-hidden="true">↓</span>
              </a>
            </span>
            <span className="magnetic" ref={secondaryRef}>
              <a
                className="btn btn--ghost"
                href="#contact"
                onClick={(e) => { e.preventDefault(); scrollTo("#contact"); }}
                data-cursor="hover"
              >
                Let&rsquo;s connect <span className="btn__icon btn__icon--ne" aria-hidden="true">↗</span>
              </a>
            </span>
          </div>

          <div className="hero__foot hero__fade">
            <span className="hero__loc">
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>
              {site.location}
            </span>
            <span className="hero__sep" aria-hidden="true" />
            <ul className="hero__socials">
              {heroSocials.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    data-cursor="hover"
                    onClick={() => track("social_click", { network: s.label, location: "hero" })}
                  >
                    {s.label} <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ---- 3D portrait stage ------------------------------------------ */}
        <div className="portrait" ref={stage}>
          <div className="portrait__intro">
            <div className="portrait__float">
              <div className="portrait__tilt" ref={tilt}>
                <span className="portrait__disc" aria-hidden="true" />
                <span className="portrait__rings" aria-hidden="true">
                  <i /><i /><i />
                </span>
                <span className="portrait__glow" aria-hidden="true" />

                <figure className="portrait__person">
                  <Picture
                    className="portrait__img"
                    src={site.profileCutout || site.profileImage}
                    alt={`Portrait of ${site.name}`}
                    width="1086"
                    height="1448"
                    fetchpriority="high"
                  />
                </figure>
                <span className="portrait__floor" aria-hidden="true" />


                <span className="portrait__spark portrait__spark--a" aria-hidden="true" />
                <span className="portrait__spark portrait__spark--b" aria-hidden="true" />
                <span className="portrait__spark portrait__spark--c" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <button
        className="hero__cue"
        onClick={() => scrollTo("#about")}
        aria-label="Scroll to content"
        data-cursor="hover"
      >
        <span className="hero__cue-line" />
        Scroll
      </button>
    </section>
  );
}
