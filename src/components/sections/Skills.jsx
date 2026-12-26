import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "../../lib/gsap";
import { useTilt } from "../../lib/interactions";
import { skills } from "../../data/site";
import "./Skills.css";

const pad = (n) => String(n).padStart(2, "0");
const ORBIT_QUERY = "(min-width: 901px)";

/* Every unique skill across all groups, remembering which groups use it. */
const ALL = (() => {
  const map = new Map();
  skills.forEach((g, gi) =>
    g.items.forEach((item) => {
      if (!map.has(item)) map.set(item, []);
      map.get(item).push(gi);
    })
  );
  return Array.from(map, ([item, groups]) => ({ item, groups }));
})();

/* Phones: the full list runs as alternating marquee rows */
const ROW_COUNT = 4;
const ROWS = Array.from({ length: ROW_COUNT }, (_, r) => {
  const size = Math.ceil(ALL.length / ROW_COUNT);
  return ALL.slice(r * size, (r + 1) * size);
});

/* Two tilted elliptical orbits (radii as % of the stage width) for a single
   group. Small groups use one ring; larger groups split ~40/60. */
const RINGS = [
  { rx: 29, ry: 17, speed: 0.16 },
  { rx: 46, ry: 27, speed: -0.1 },
];
function ringPlan(n) {
  if (n <= 6) return Array.from({ length: n }, (_, i) => ({ ring: 1, angle: (i / n) * Math.PI * 2 }));
  const inner = Math.max(3, Math.floor(n * 0.4));
  const outer = n - inner;
  return Array.from({ length: n }, (_, i) =>
    i < inner
      ? { ring: 0, angle: (i / inner) * Math.PI * 2 + 0.4 }
      : { ring: 1, angle: ((i - inner) / outer) * Math.PI * 2 }
  );
}

/* All skills: evenly spread over a sphere (Fibonacci lattice). */
const SPHERE = { rx: 0.47, ry: 0.47, speed: 0.12, tilt: -0.32 };
function spherePlan(n) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = golden * i;
    return { sx: Math.cos(t) * r, sy: y, sz: Math.sin(t) * r };
  });
}

function useMedia(query) {
  const [match, setMatch] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const apply = () => setMatch(mq.matches);
    if (mq.addEventListener) mq.addEventListener("change", apply);
    else mq.addListener(apply);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", apply);
      else mq.removeListener(apply);
    };
  }, [query]);
  return match;
}

export default function Skills() {
  const root = useRef(null);
  const stageRef = useRef(null);
  const tiltRef = useRef(null);
  const hubRef = useRef(null);
  const chips = useRef([]); // per chip: { el, p, ring/angle | sx/sy/sz }
  const hovering = useRef(false);
  const [active, setActive] = useState(null); // null = all skills
  const [peek, setPeek] = useState(null); // group of the skill under the pointer (all view)
  const [inView, setInView] = useState(false);
  const orbitMode = useMedia(ORBIT_QUERY);

  useTilt(tiltRef, { max: 7 });

  const isAll = active === null;
  const entries = isAll
    ? ALL
    : skills[active].items.map((item) => ({ item, groups: [active] }));
  const layout = isAll ? spherePlan(entries.length) : ringPlan(entries.length);
  const hubGroup = isAll ? peek : active;

  const select = (i) => {
    setPeek(null);
    setActive(i);
  };

  // Visibility: the animation loop only runs while the section is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Motion loop — places every chip on its orbit (one group) or on the
  // rotating sphere (all skills), with depth driving scale, dimming and
  // stacking. Eases to a stop while the stage is hovered.
  useEffect(() => {
    if (!orbitMode || !inView) return;
    let raf = 0;
    let last = performance.now();
    let rot = [0, 0];
    let spin = 0;
    let speedK = prefersReducedMotion ? 0 : 1;
    const stage = stageRef.current;

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = prefersReducedMotion || hovering.current ? 0 : 1;
      speedK += (target - speedK) * Math.min(1, dt * 4);
      rot = rot.map((r, k) => r + RINGS[k].speed * speedK * dt);
      spin += SPHERE.speed * speedK * dt;

      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const cy = h * 0.02;
      const cosS = Math.cos(spin), sinS = Math.sin(spin);
      const cosT = Math.cos(SPHERE.tilt), sinT = Math.sin(SPHERE.tilt);

      chips.current.forEach((c) => {
        if (!c || !c.el) return;
        let x, y, d; // d: 0 back … 1 front
        if (c.sx !== undefined) {
          const x1 = c.sx * cosS - c.sz * sinS;
          const z1 = c.sx * sinS + c.sz * cosS;
          const y2 = c.sy * cosT - z1 * sinT;
          const z2 = c.sy * sinT + z1 * cosT;
          x = x1 * SPHERE.rx * w * c.p;
          y = y2 * SPHERE.ry * h * c.p + cy;
          d = (z2 + 1) / 2;
        } else {
          const ring = RINGS[c.ring];
          const a = c.angle + rot[c.ring];
          x = Math.cos(a) * (ring.rx / 100) * w * c.p;
          y = Math.sin(a) * (ring.ry / 100) * w * c.p + cy;
          d = (Math.sin(a) + 1) / 2;
        }
        const s = (c.sx !== undefined ? 0.55 + 0.45 * d : 0.78 + 0.22 * d) * (0.4 + 0.6 * c.p);
        c.el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
        c.el.style.zIndex = String(Math.round(10 + d * 90));
        c.el.style.setProperty("--depth", d.toFixed(3));
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [orbitMode, inView, active]);

  // Entrance for each view: chips burst out of the hub.
  useEffect(() => {
    const els = Array.from(stageRef.current?.querySelectorAll(".orbit__chip") || []);
    if (!orbitMode) els.forEach((el) => { el.style.transform = ""; el.style.zIndex = ""; });
    chips.current = els.map((el, i) => ({ el, p: 1, ...layout[i] }));
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      if (orbitMode) {
        chips.current.forEach((c) => { c.p = 0; });
        const stagger = isAll ? 0.012 : 0.045;
        gsap.to(chips.current, { p: 1, duration: 1.2, ease: "expo.out", stagger });
        gsap.fromTo(els.map((e) => e.firstElementChild), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, stagger });
      } else if (isAll) {
        gsap.from(".orbit__row", { autoAlpha: 0, x: (i) => (i % 2 ? 40 : -40), duration: 0.9, ease: "power3.out", stagger: 0.06 });
      } else {
        gsap.from(els, { y: 18, scale: 0.85, autoAlpha: 0, duration: 0.6, ease: "back.out(1.6)", stagger: isAll ? 0.012 : 0.035 });
      }
      gsap.from(".orbit__hub-in > *", { y: 16, autoAlpha: 0, duration: 0.6, ease: "power3.out", stagger: 0.06 });
      gsap.fromTo(hubRef.current, { scale: 0.9 }, { scale: 1, duration: 0.9, ease: "elastic.out(1, 0.5)" });
    }, stageRef);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, orbitMode]);

  // Section reveal
  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.from(".skills__title .mask > span", {
        yPercent: 110, duration: 1.1, ease: "power4.out",
        scrollTrigger: { trigger: ".skills__head", start: "top 85%" },
      });
      gsap.from(".skills__cat", {
        x: -30, autoAlpha: 0, duration: 0.8, ease: "power3.out", stagger: 0.05,
        scrollTrigger: { trigger: ".skills__layout", start: "top 80%" },
      });
      gsap.from(".orbit", {
        scale: 0.85, autoAlpha: 0, duration: 1.3, ease: "expo.out",
        scrollTrigger: { trigger: ".skills__layout", start: "top 80%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const tabs = [{ key: "all", i: null, name: "All skills", count: ALL.length }].concat(
    skills.map((g, i) => ({ key: g.group, i, name: g.group, count: g.items.length }))
  );

  return (
    <section className="skills section section--alt" id="skills" ref={root}>
      <div className="container">
        <header className="sec-head skills__head">
          <span className="eyebrow">( 02 / Capabilities )</span>
          <div className="skills__head-row">
            <h2 className="sec-title skills__title">
              <span className="mask"><span>Stack &amp; <em className="serif">tooling</em></span></span>
            </h2>
            <span className="skills__hint" aria-hidden="true">
              {orbitMode ? "( Hover a category )" : "( Tap a category )"}
            </span>
          </div>
        </header>

        {/* Leaving the list + stage area returns to the all-skills sphere */}
        <div className="skills__layout" onMouseLeave={() => orbitMode && select(null)}>
          <div className="skills__cats" role="tablist" aria-label="Skill categories">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={t.i === active}
                className={`skills__cat ${t.i === null ? "skills__cat--all" : ""} ${t.i === active ? "is-active" : ""}`}
                onMouseEnter={() => orbitMode && select(t.i)}
                onFocus={() => select(t.i)}
                onClick={() => select(t.i)}
              >
                <span className="skills__cat-idx">{t.i === null ? "✦" : pad(t.i + 1)}</span>
                <span className="skills__cat-name">{t.name}</span>
                <span className="skills__cat-count">{pad(t.count)}</span>
              </button>
            ))}
          </div>

          <div
            className={`orbit ${isAll ? "orbit--all" : ""} ${isAll && peek !== null ? "is-peeking" : ""}`}
            ref={stageRef}
            onMouseEnter={() => { hovering.current = true; }}
            onMouseLeave={() => { hovering.current = false; setPeek(null); }}
          >
            <div className="orbit__tilt" ref={tiltRef}>
              <span className="orbit__guide orbit__guide--0" aria-hidden="true" />
              <span className="orbit__guide orbit__guide--1" aria-hidden="true" />

              <div className="orbit__hub" ref={hubRef}>
                <div className="orbit__hub-in" key={active === null ? "all" : active}>
                  <span className="orbit__hub-idx">
                    {hubGroup === null ? `${pad(skills.length)} categories` : `${pad(hubGroup + 1)} / ${pad(skills.length)}`}
                  </span>
                  <span className="orbit__hub-name">{hubGroup === null ? "All skills" : skills[hubGroup].group}</span>
                  <span className="orbit__hub-count">
                    <b>{pad(hubGroup === null ? ALL.length : skills[hubGroup].items.length)}</b> skills
                  </span>
                </div>
              </div>

              {isAll && !orbitMode ? (
                <div className="orbit__marquee" role="tabpanel" aria-label="All skills">
                  {ROWS.map((row, r) => (
                    <div className={`orbit__row ${r % 2 ? "orbit__row--rev" : ""}`} key={r} style={{ "--dur": `${50 + r * 7}s` }}>
                      <ul className="orbit__row-track">
                        {row.concat(row).map((e, k) => (
                          <li className="orbit__chip" key={k} aria-hidden={k >= row.length ? "true" : undefined}>
                            <span className="orbit__chip-in">{e.item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : (
                <ul
                  className="orbit__chips"
                  role="tabpanel"
                  aria-label={isAll ? "All skills" : `${skills[active].group} skills`}
                >
                  {entries.map((e) => (
                    <li
                      className={`orbit__chip ${isAll && peek !== null && e.groups.includes(peek) ? "is-kin" : ""}`}
                      key={`${active === null ? "all" : active}-${e.item}`}
                      onMouseEnter={isAll && orbitMode ? () => setPeek(e.groups[0]) : undefined}
                    >
                      <span className="orbit__chip-in">{e.item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Complete grouped list for search engines and screen readers */}
        <div className="sr-only">
          {skills.map((g) => (
            <div key={g.group}>
              <h3>{g.group}</h3>
              <ul>{g.items.map((it) => <li key={it}>{it}</li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
