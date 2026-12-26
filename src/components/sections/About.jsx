import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "../../lib/gsap";
import { about, education, experience, skills } from "../../data/site";
import { projects } from "../../data/projects";
import "./About.css";

/* Stats are derived from the content files — never typed in by hand — so
   they always match what the rest of the site shows. */
const latestEdu = education[0];
const cgpa = latestEdu && latestEdu.score.match(/[\d.]+/);
const STATS = [
  { value: experience.length, decimals: 0, label: "Professional roles" },
  { value: projects.length, decimals: 0, label: "Selected projects" },
  { value: new Set(skills.flatMap((g) => g.items)).size, decimals: 0, label: "Skills & tools" },
  cgpa && {
    value: parseFloat(cgpa[0]),
    decimals: (cgpa[0].split(".")[1] || "").length,
    label: `${latestEdu.degree.split(",")[0]} CGPA`,
  },
].filter(Boolean);

export default function About() {
  const root = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      // Word-by-word color scrub on the big statement
      gsap.to(".about__word", {
        color: "var(--fg)",
        ease: "none",
        stagger: 0.1,
        scrollTrigger: {
          trigger: ".about__statement",
          start: "top 80%",
          end: "center 55%",
          scrub: true,
        },
      });

      // Count-up stats
      gsap.utils.toArray(".about__stat-num").forEach((el) => {
        const target = parseFloat(el.dataset.value);
        const decimals = parseInt(el.dataset.decimals, 10) || 0;
        const counter = { v: 0 };
        gsap.to(counter, {
          v: target,
          duration: 1.8,
          ease: "power3.out",
          scrollTrigger: { trigger: ".about__stats", start: "top 85%" },
          onUpdate: () => { el.textContent = counter.v.toFixed(decimals); },
          onStart: () => { el.textContent = (0).toFixed(decimals); },
        });
      });
      gsap.from(".about__stat", {
        y: 30, autoAlpha: 0, duration: 0.9, ease: "power3.out", stagger: 0.08,
        scrollTrigger: { trigger: ".about__stats", start: "top 85%" },
      });
      gsap.from(".about__stats-line", {
        scaleX: 0, transformOrigin: "left center", duration: 1.4, ease: "power3.inOut",
        scrollTrigger: { trigger: ".about__stats", start: "top 85%" },
      });

      // Column fade-ups on enter
      gsap.utils.toArray(".about__reveal").forEach((el) => {
        gsap.from(el, {
          y: 34,
          autoAlpha: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%" },
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  // Split the statement into words while preserving spaces
  const words = about.statement.split(" ");

  return (
    <section className="about section" id="about" ref={root}>
      <div className="container">
        <span className="eyebrow about__eyebrow">( 01 / About )</span>

        <h2 className="about__statement">
          <span className="sr-only">{about.statement}</span>
          {words.map((word, i) => (
            <span className="about__word" key={i} aria-hidden="true">
              {word}
              {i < words.length - 1 ? " " : ""}
            </span>
          ))}
        </h2>

        <div className="about__stats">
          <span className="about__stats-line" aria-hidden="true" />
          <dl className="about__stats-grid">
            {STATS.map((s) => (
              <div className="about__stat" key={s.label}>
                <dt className="about__stat-label">{s.label}</dt>
                <dd className="about__stat-value">
                  <span
                    className="about__stat-num"
                    data-value={s.value}
                    data-decimals={s.decimals}
                  >
                    {s.value.toFixed(s.decimals)}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="about__grid">
          <aside className="about__aside">
            <div className="about__card about__reveal">
              <span className="label about__card-label">Profile</span>
              <dl className="about__facts">
                {about.facts.map((f) => (
                  <div className="about__fact" key={f.label}>
                    <dt className="about__fact-label">{f.label}</dt>
                    <dd className="about__fact-value">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {education.length > 0 && (
              <div className="about__card about__reveal">
                <span className="label about__card-label">Education</span>
                <ol className="about__edu">
                  {education.map((e) => (
                    <li className="about__edu-item" key={`${e.degree}-${e.period}`}>
                      <div className="about__edu-top">
                        <span className="about__edu-period">{e.period}</span>
                        <span className="about__edu-score">{e.score}</span>
                      </div>
                      <h3 className="about__edu-degree">{e.degree}</h3>
                      <p className="about__edu-inst">
                        {e.institution}
                        {e.location && <span> · {e.location}</span>}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </aside>

          <div className="about__body">
            {about.paragraphs.map((p, i) => (
              <p className={`about__p about__reveal ${i === 0 ? "about__p--lead" : ""}`} key={i}>
                {p}
              </p>
            ))}

            <blockquote className="about__quote about__reveal">
              <span className="about__quote-mark" aria-hidden="true">
                &ldquo;
              </span>
              <p>{about.quote}</p>
            </blockquote>

            <div className="about__interests about__reveal">
              <span className="label">Interests</span>
              <ul className="tags about__tags" aria-label="Interests">
                {about.interests.map((it) => (
                  <li className="tag about__tag" key={it}>
                    {it}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
