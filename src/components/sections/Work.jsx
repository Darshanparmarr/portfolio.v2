import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "../../lib/gsap";
import { track } from "../../lib/analytics";
import { projects } from "../../data/projects";
import { projects as profileProjects } from "../../data/site";
import Picture from "../Picture";
import "./Work.css";

const pad = (n) => String(n).padStart(2, "0");
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/* One list for the whole section: the visual showcase (projects.js) first,
   then featured entries from site.js that aren't already shown (matched by
   title). Those have no screenshot, so they get a typographic card. */
const shownTitles = new Set(projects.map((p) => norm(p.title)));
const ITEMS = [
  ...projects.map((p) => ({
    key: p.id,
    title: p.title,
    category: p.category,
    detail: p.year,
    role: p.role,
    description: p.description,
    stack: p.stack,
    image: p.image,
    link: p.link,
  })),
  ...profileProjects
    .filter((p) => p.featured && !shownTitles.has(norm(p.title)))
    .map((p) => ({
      key: norm(p.title),
      title: p.title,
      category: p.category,
      detail: p.type,
      description: p.description,
      stack: p.technologies,
    })),
];

const LIST_QUERY = "(hover: hover) and (pointer: fine) and (min-width: 901px)";

/* Letters that roll over to an accent copy on hover. Words stay unbroken. */
function Roll({ text }) {
  let n = 0;
  return (
    <span className="roll" aria-hidden="true">
      {text.split(" ").map((word, w, words) => (
        <span className="roll__word" key={w}>
          {[...word].map((c) => {
            const i = n++;
            return (
              <span className="roll__c" key={i} style={{ "--i": i }}>
                {/* outer layer: GSAP scroll reveal · inner spans: CSS hover roll */}
                <span className="roll__in">
                  <span>{c}</span>
                  <span>{c}</span>
                </span>
              </span>
            );
          })}
          {w < words.length - 1 && <span className="roll__space"> </span>}
        </span>
      ))}
    </span>
  );
}

/* Card used in place of a screenshot for research / ML projects. */
function TypeCard({ item, index }) {
  return (
    <div className="typecard">
      <span className="typecard__num">{pad(index + 1)}</span>
      <span className="typecard__kind">{item.detail}</span>
      <span className="typecard__title">{item.title}</span>
      <span className="typecard__cat">{item.category}</span>
    </div>
  );
}

function Media({ item, index, eager }) {
  const [contain, setContain] = useState(false);
  if (!item.image) return <TypeCard item={item} index={index} />;
  return (
    <Picture
      className={`wk-img ${contain ? "wk-img--contain" : ""}`}
      src={item.image}
      alt={`${item.title} preview`}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onLoad={(e) => {
        const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
        if (w && h && w / h < 1.2) setContain(true);
      }}
    />
  );
}

const onOpen = (item) => track("project_click", { project: item.title, url: item.link });

/* =========================================================================
   DESKTOP — kinetic title list + cursor-following 3D preview
   ========================================================================= */
function ProjectList() {
  const listRef = useRef(null);
  const previewRef = useRef(null);
  const tiltRef = useRef(null);
  const current = useRef(-1);
  const api = useRef({ show: () => {}, hide: () => {} });
  const [armed, setArmed] = useState(false);

  // Only mount the preview images once the section is close to the viewport.
  useEffect(() => {
    const el = listRef.current;
    if (!el || typeof IntersectionObserver === "undefined") { setArmed(true); return; }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setArmed(true); io.disconnect(); }
    }, { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const preview = previewRef.current;
    const tilt = tiltRef.current;
    if (!preview || !tilt) return;
    const slides = () => preview.querySelectorAll(".wk-preview__slide");
    const reduce = prefersReducedMotion;

    gsap.set(preview, { xPercent: -50, yPercent: -50, autoAlpha: 0, scale: 0.6 });
    const xTo = gsap.quickTo(preview, "x", { duration: reduce ? 0.01 : 0.65, ease: "power3" });
    const yTo = gsap.quickTo(preview, "y", { duration: reduce ? 0.01 : 0.65, ease: "power3" });
    const rotTo = gsap.quickTo(tilt, "rotation", { duration: 0.6, ease: "power3" });
    const ryTo = gsap.quickTo(tilt, "rotationY", { duration: 0.6, ease: "power3" });
    const skTo = gsap.quickTo(tilt, "skewX", { duration: 0.6, ease: "power3" });
    gsap.set(tilt, { transformPerspective: 900 });

    let lastX = window.innerWidth / 2;
    let lastY = window.innerHeight / 2;
    let settle = null;

    const move = (e) => {
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      lastY = e.clientY;
      xTo(lastX);
      yTo(lastY);
      if (reduce) return;
      const v = gsap.utils.clamp(-1, 1, dx / 40);
      rotTo(v * 7);
      ryTo(v * 18);
      skTo(v * -6);
      clearTimeout(settle);
      settle = setTimeout(() => { rotTo(0); ryTo(0); skTo(0); }, 90);
    };

    const show = (i) => {
      const all = slides();
      const next = all[i];
      if (!next) return;
      const prev = current.current;
      if (prev === -1) {
        gsap.set(preview, { x: lastX, y: lastY });
        xTo(lastX); yTo(lastY);
      }
      gsap.to(preview, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "power3.out", overwrite: "auto" });
      if (prev === i) return;

      // Wipe the new slide in over the old one, direction follows the list.
      const fromBottom = i > prev;
      all.forEach((s, k) => { s.style.zIndex = k === i ? 2 : k === prev ? 1 : 0; });
      gsap.killTweensOf(next);
      gsap.fromTo(
        next,
        { clipPath: fromBottom ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: reduce ? 0 : 0.7, ease: "expo.out" }
      );
      const media = next.querySelector(".wk-preview__media");
      if (media && !reduce) {
        gsap.fromTo(media, { scale: 1.35, yPercent: fromBottom ? 12 : -12 }, { scale: 1, yPercent: 0, duration: 0.9, ease: "expo.out" });
      }
      current.current = i;
    };

    const hide = () => {
      // overwrite: a still-running show fade must not outlast (and undo) the hide
      gsap.to(preview, { autoAlpha: 0, scale: 0.6, duration: 0.4, ease: "power3.out", overwrite: "auto" });
      rotTo(0); ryTo(0); skTo(0);
      current.current = -1;
    };

    api.current = { show, hide };

    // Scrolling moves the page under a still pointer without firing
    // mouseenter/leave, so re-check what's under it: switch to the row now
    // beneath the pointer, or hide once it's off the list.
    let seen = false;
    let raf = 0;
    const recheck = () => {
      raf = 0;
      if (!seen) return;
      const el = document.elementFromPoint(lastX, lastY);
      const row = el && el.closest(".wk-row");
      if (row && listRef.current && listRef.current.contains(row)) show(Number(row.dataset.index));
      else if (current.current !== -1) hide();
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(recheck); };
    const onMove = (e) => { seen = true; move(e); };
    const leaveWindow = (e) => { if (!e.relatedTarget && current.current !== -1) hide(); };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", leaveWindow);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", leaveWindow);
      window.removeEventListener("blur", hide);
      cancelAnimationFrame(raf);
      clearTimeout(settle);
    };
  }, [armed]);

  // Scroll reveal: rows rise in, titles roll up from their mask, lines draw.
  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray(".wk-row").forEach((row) => {
        const st = { trigger: row, start: "top 92%" };
        gsap.from(row.querySelectorAll(".roll__in"), {
          yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.012, scrollTrigger: st,
        });
        gsap.from(row.querySelectorAll(".wk-row__idx, .wk-row__meta, .wk-row__arrow"), {
          autoAlpha: 0, y: 16, duration: 0.8, ease: "power3.out", stagger: 0.06, scrollTrigger: st,
        });
        gsap.from(row.querySelector(".wk-row__line"), {
          scaleX: 0, transformOrigin: "left center", duration: 1.2, ease: "power3.inOut", scrollTrigger: st,
        });
      });
    }, listRef);
    return () => ctx.revert();
  }, []);

  return (
    <>
      <ol
        className="wk-list"
        ref={listRef}
        onMouseLeave={() => api.current.hide()}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) api.current.hide(); }}
      >
        {ITEMS.map((item, i) => {
          const inner = (
            <>
              <span className="wk-row__idx">{pad(i + 1)}</span>
              <span className="wk-row__title">
                <span className="sr-only">{item.title}</span>
                <Roll text={item.title} />
              </span>
              <span className="wk-row__meta">
                <span>{item.category}</span>
                <span className="wk-row__detail">{item.detail}</span>
              </span>
              <span className="wk-row__arrow" aria-hidden="true">{item.link ? "↗" : "✦"}</span>
              <span className="sr-only">
                {item.description} Built with {item.stack.join(", ")}.
              </span>
            </>
          );
          return (
            <li className="wk-row" key={item.key} data-index={i} onMouseEnter={() => api.current.show(i)}>
              {item.link ? (
                <a
                  className="wk-row__link"
                  href={item.link}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="hover"
                  data-cursor-text="View"
                  aria-label={`${item.title} — open project (opens in new tab)`}
                  onClick={() => onOpen(item)}
                  onFocus={() => api.current.show(i)}
                >
                  {inner}
                </a>
              ) : (
                <div className="wk-row__link wk-row__link--static">{inner}</div>
              )}
              <span className="wk-row__line" aria-hidden="true" />
            </li>
          );
        })}
      </ol>

      <div className="wk-preview" ref={previewRef} aria-hidden="true">
        <div className="wk-preview__tilt" ref={tiltRef}>
          {armed && ITEMS.map((item, i) => (
            <div className="wk-preview__slide" key={item.key}>
              <div className="wk-preview__media">
                <Media item={item} index={i} eager />
              </div>
              <div className="wk-preview__info">
                <div className="wk-preview__top">
                  <span>{pad(i + 1)} / {pad(ITEMS.length)}</span>
                  {item.role && <span>{item.role}</span>}
                </div>
                <ul className="wk-preview__stack">
                  {item.stack.slice(0, 5).map((s) => <li key={s}>{s}</li>)}
                  {item.stack.length > 5 && <li>+{item.stack.length - 5}</li>}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* =========================================================================
   TOUCH / NARROW — swipeable coverflow carousel
   ========================================================================= */
function ProjectCarousel() {
  const trackRef = useRef(null);
  const barRef = useRef(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const cards = Array.from(track.querySelectorAll(".wk-card"));
    let raf = 0;

    const update = () => {
      raf = 0;
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestD = Infinity;
      cards.forEach((card, i) => {
        const c = card.offsetLeft + card.offsetWidth / 2;
        const d = (c - mid) / card.offsetWidth;
        if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
        if (prefersReducedMotion) return;
        const k = gsap.utils.clamp(-1.5, 1.5, d);
        const inner = card.firstElementChild;
        inner.style.transform =
          `perspective(900px) rotateY(${(-k * 14).toFixed(2)}deg) scale(${(1 - Math.min(Math.abs(k), 1) * 0.08).toFixed(3)})`;
        inner.style.opacity = String(1 - Math.min(Math.abs(k), 1) * 0.35);
      });
      setActive(best);
      const max = track.scrollWidth - track.clientWidth;
      if (barRef.current) barRef.current.style.transform = `scaleX(${max > 0 ? Math.max(0.06, track.scrollLeft / max) : 1})`;
    };

    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      track.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Cards fan in from the right the first time the carousel is reached.
  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.from(".wk-card", {
        x: 120, autoAlpha: 0, duration: 1.1, ease: "expo.out", stagger: 0.08,
        scrollTrigger: { trigger: trackRef.current, start: "top 85%" },
      });
    }, trackRef);
    return () => ctx.revert();
  }, []);

  return (
    <div className="wk-carousel">
      <ul className="wk-track" ref={trackRef}>
        {ITEMS.map((item, i) => {
          const body = (
            <div className="wk-card__inner">
              <div className="wk-card__media">
                <Media item={item} index={i} />
                <span className="wk-card__num">{pad(i + 1)}</span>
                {item.link && <span className="wk-card__go" aria-hidden="true">↗</span>}
              </div>
              <div className="wk-card__body">
                <p className="wk-card__meta">
                  <span>{item.category}</span>
                  <span>{item.detail}</span>
                </p>
                <h3 className="wk-card__title">{item.title}</h3>
                <ul className="wk-card__stack" aria-label={`${item.title} tech stack`}>
                  {item.stack.map((s) => <li key={s}>{s}</li>)}
                </ul>
                <span className="sr-only">{item.description}</span>
              </div>
            </div>
          );
          return (
            <li className="wk-card" key={item.key}>
              {item.link ? (
                <a
                  href={item.link}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${item.title} — open project (opens in new tab)`}
                  onClick={() => onOpen(item)}
                >
                  {body}
                </a>
              ) : body}
            </li>
          );
        })}
      </ul>

      <div className="wk-carousel__foot" aria-hidden="true">
        <span className="wk-carousel__count">
          <b>{pad(active + 1)}</b> / {pad(ITEMS.length)}
        </span>
        <span className="wk-carousel__bar"><span ref={barRef} /></span>
        <span className="wk-carousel__hint">Swipe ⟶</span>
      </div>
    </div>
  );
}

export default function Work() {
  const root = useRef(null);
  const [listMode, setListMode] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(LIST_QUERY).matches
  );

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(LIST_QUERY);
    const apply = () => setListMode(mq.matches);
    if (mq.addEventListener) mq.addEventListener("change", apply);
    else mq.addListener(apply);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", apply);
      else mq.removeListener(apply);
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.from(".work__title .mask > span", {
        yPercent: 110,
        duration: 1.05,
        ease: "power4.out",
        scrollTrigger: { trigger: ".work__head", start: "top 85%" },
      });
      gsap.from(".work__ghost", {
        xPercent: 12,
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="work section" id="work" ref={root}>
      <span className="work__ghost" aria-hidden="true">Work — Work — Work</span>
      <div className="container">
        <header className="sec-head work__head">
          <span className="eyebrow">( 03 / Selected Work )</span>
          <div className="work__head-row">
            <h2 className="sec-title work__title">
              <span className="mask">
                <span>
                  Selected <em className="serif">work</em>
                  <sup className="work__count">({pad(ITEMS.length)})</sup>
                </span>
              </span>
            </h2>
            <span className="work__hint" aria-hidden="true">
              {listMode ? "( Hover to preview )" : "( Swipe to explore )"}
            </span>
          </div>
        </header>

        {listMode ? <ProjectList key="list" /> : <ProjectCarousel key="carousel" />}
      </div>
    </section>
  );
}
