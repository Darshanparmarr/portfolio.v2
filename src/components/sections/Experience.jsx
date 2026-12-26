import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "../../lib/gsap";
import { experience } from "../../data/site";
import "./Experience.css";

export default function Experience() {
  const root = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Light up each entry's marker as it crosses the reading line.
      gsap.utils.toArray(".xp__item").forEach((item) => {
        ScrollTrigger.create({
          trigger: item,
          start: "top 65%",
          end: "bottom 65%",
          toggleClass: { targets: item, className: "is-active" },
        });
      });

      if (prefersReducedMotion) return;

      // Draw the vertical rail as the user scrolls through the list.
      gsap.fromTo(
        ".xp__rail-fill",
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          transformOrigin: "top center",
          scrollTrigger: {
            trigger: ".xp__list",
            start: "top 65%",
            end: "bottom 65%",
            scrub: true,
          },
        }
      );

      // Slide in from the side on wide screens, rise up on narrow ones.
      const wide = window.matchMedia("(min-width: 1025px)").matches;
      gsap.utils.toArray(".xp__item").forEach((item) => {
        gsap.from(item.querySelector(".xp__card"), {
          x: wide ? 40 : 0,
          y: wide ? 0 : 36,
          autoAlpha: 0,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: { trigger: item, start: "top 85%" },
        });
      });

      gsap.from(".xp__heading .mask > span", {
        yPercent: 110,
        duration: 1.1,
        ease: "power4.out",
        stagger: 0.1,
        scrollTrigger: { trigger: ".xp__head", start: "top 85%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section className="xp section section--alt" id="experience" ref={root}>
      <div className="container xp__layout">
        <header className="xp__head">
          <span className="eyebrow">( 04 / Experience )</span>
          <h2 className="sec-title xp__heading">
            <span className="mask"><span>Where I&rsquo;ve</span></span>
            <span className="mask"><span><em className="serif">worked</em></span></span>
          </h2>
          <p className="xp__count">
            <span className="xp__count-num">{String(experience.length).padStart(2, "0")}</span>
            <span className="label">Roles</span>
          </p>
        </header>

        <div className="xp__timeline">
          <span className="xp__rail" aria-hidden="true">
            <span className="xp__rail-fill" />
          </span>

          <ol className="xp__list">
            {experience.map((item, i) => (
              <li
                className={"xp__item" + (item.current ? " xp__item--current" : "")}
                key={`${item.company}-${i}`}
              >
                <span className="xp__marker" aria-hidden="true">
                  <span className="xp__dot" />
                </span>

                <article className="xp__card">
                  <div className="xp__meta">
                    <span className="xp__period">{item.period}</span>
                    {item.current && <span className="xp__now">Current</span>}
                    {item.location && <span className="xp__loc">{item.location}</span>}
                  </div>

                  <h3 className="xp__role">{item.role}</h3>
                  <p className="xp__company">{item.company}</p>

                  {item.summary && <p className="xp__summary">{item.summary}</p>}

                  {item.tags && item.tags.length > 0 && (
                    <ul className="tags xp__tags" aria-label={`${item.company} technologies`}>
                      {item.tags.map((tag) => (
                        <li className="tag" key={tag}>{tag}</li>
                      ))}
                    </ul>
                  )}
                </article>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
