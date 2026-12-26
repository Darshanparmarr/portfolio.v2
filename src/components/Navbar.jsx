import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { site, socials } from "../data/site";
import { scrollTo } from "../lib/SmoothScroll";
import { track } from "../lib/analytics";
import { useMagnetic } from "../lib/interactions";
import "./Navbar.css";

const LINKS = [
  { label: "About", target: "#about" },
  { label: "Skills", target: "#skills" },
  { label: "Projects", target: "#work" },
  { label: "Experience", target: "#experience" },
  { label: "Contact", target: "#contact" },
  {
    label: "Resume",
    target: "/DarshanParmarResume2.pdf",
    external: true,
  },
];

const SECTION_IDS = ["home", ...LINKS.filter((l) => !l.external).map((l) => l.target.slice(1))];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("home");
  const burgerRef = useRef(null);
  const menuRef = useRef(null);
  const linksRef = useRef(null);
  const indicatorRef = useRef(null);
  const progressRef = useRef(null);
  const ctaRef = useRef(null);

  useMagnetic(ctaRef, 0.25);

  // Background state + scroll progress (one passive listener, rAF-throttled).
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      setScrolled(y > 40);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Active-section tracking: a section is "current" when it crosses the
  // horizontal band just above the middle of the viewport.
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  // Slide the pill indicator under the active link.
  useLayoutEffect(() => {
    const place = () => {
      const ind = indicatorRef.current;
      const wrap = linksRef.current;
      if (!ind || !wrap) return;
      const link = wrap.querySelector(`a[data-id="${active}"]`);
      if (!link) {
        ind.style.opacity = "0";
        return;
      }
      ind.style.opacity = "1";
      ind.style.width = `${link.offsetWidth}px`;
      ind.style.transform = `translateX(${link.offsetLeft}px)`;
    };
    place();
    window.addEventListener("resize", place);
    // Re-measure once web fonts swap in, since link widths change.
    document.fonts?.ready?.then(place);
    return () => window.removeEventListener("resize", place);
  }, [active]);

  // Lock scroll + manage focus while the fullscreen menu is open.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    window.__lenis?.[open ? "stop" : "start"]?.();

    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        burgerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const raf = requestAnimationFrame(() => menuRef.current?.querySelector("a")?.focus());
    return () => {
      document.removeEventListener("keydown", onKey);
      cancelAnimationFrame(raf);
    };
  }, [open]);

  // Close the mobile menu if the viewport grows past the mobile breakpoint.
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1025px)");
    const onChange = (e) => { if (e.matches) setOpen(false); };
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);

  const go = (e, target) => {
    e.preventDefault();
    const wasOpen = open;
    setOpen(false);
    setTimeout(() => scrollTo(target), wasOpen ? 450 : 0);
  };

  return (
    <>
      <div className="nav-progress" aria-hidden="true">
        <span ref={progressRef} />
      </div>

      <header className={`nav ${scrolled ? "is-scrolled" : ""} ${open ? "is-menu-open" : ""}`}>
        <div className="nav__inner">
          <a href="#home" className="nav__brand" onClick={(e) => go(e, "#home")} data-cursor="hover" aria-label={`${site.name} — back to top`}>
            <span className="nav__mono" aria-hidden="true">{site.initials}</span>
            <span className="nav__name">
              {site.firstName}<span className="nav__deg">°</span>
            </span>
          </a>

          <nav className="nav__links" ref={linksRef} aria-label="Primary">
            <span className="nav__indicator" ref={indicatorRef} aria-hidden="true" />
            {LINKS.map((l) =>
              l.external ? (
                <a
                  key={l.target}
                  href={l.target}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="hover"
                  onClick={() => track("resume_click", { location: "nav" })}
                >
                  {l.label}
                  <span className="nav__ext" aria-hidden="true">↗</span>
                </a>
              ) : (
                <a
                  key={l.target}
                  href={l.target}
                  data-id={l.target.slice(1)}
                  className={active === l.target.slice(1) ? "is-active" : ""}
                  aria-current={active === l.target.slice(1) ? "true" : undefined}
                  onClick={(e) => go(e, l.target)}
                  data-cursor="hover"
                >
                  {l.label}
                </a>
              )
            )}
          </nav>

          <div className="nav__right">
            <span className="nav__status">
              <i className="pulse-dot" aria-hidden="true" /> {site.available ? "Available" : "Busy"}
            </span>
            <span className="magnetic nav__cta-wrap" ref={ctaRef}>
              <a href="#contact" className="btn btn--solid nav__cta" onClick={(e) => go(e, "#contact")} data-cursor="hover">
                Let&rsquo;s talk
              </a>
            </span>
            <button
              ref={burgerRef}
              className={`nav__burger ${open ? "is-open" : ""}`}
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              <span /><span />
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-menu"
        ref={menuRef}
        className={`menu ${open ? "is-open" : ""}`}
        aria-hidden={!open}
      >
        <div className="menu__glow" aria-hidden="true" />
        <nav className="menu__links" aria-label="Mobile">
          {LINKS.map((l, i) => {
            const style = { transitionDelay: open ? `${0.06 * i + 0.15}s` : "0s" };
            const inner = (
              <>
                <span className="menu__index">0{i + 1}</span>
                <span className="menu__label">{l.label}</span>
                {l.external && <span className="menu__ext" aria-hidden="true">↗</span>}
              </>
            );
            return l.external ? (
              <a
                key={l.target}
                href={l.target}
                target="_blank"
                rel="noopener noreferrer"
                style={style}
                tabIndex={open ? 0 : -1}
                onClick={() => { track("resume_click", { location: "menu" }); setOpen(false); }}
              >
                {inner}
              </a>
            ) : (
              <a
                key={l.target}
                href={l.target}
                className={active === l.target.slice(1) ? "is-active" : ""}
                onClick={(e) => go(e, l.target)}
                style={style}
                tabIndex={open ? 0 : -1}
              >
                {inner}
              </a>
            );
          })}
        </nav>
        <div className="menu__foot">
          <a href={`mailto:${site.email}`} tabIndex={open ? 0 : -1} className="menu__email" onClick={() => track("contact_click", { method: "email", location: "menu" })}>
            {site.email}
          </a>
          <div className="menu__socials">
            {socials.filter((s) => s.label !== "Portfolio").map((s) => (
              <a key={s.label} href={s.url} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1} onClick={() => track("social_click", { network: s.label })}>
                {s.label} ↗
              </a>
            ))}
          </div>
          <span className="menu__loc">{site.location}</span>
        </div>
      </div>
    </>
  );
}
