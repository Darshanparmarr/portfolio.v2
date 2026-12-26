import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "../../lib/gsap";
import { scrollTo } from "../../lib/SmoothScroll";
import { track } from "../../lib/analytics";
import { useMagnetic } from "../../lib/interactions";
import { site, socials } from "../../data/site";
import ContactForm from "./ContactForm";
import "./Contact.css";

export default function Contact() {
  const root = useRef(null);
  const orbRef = useRef(null);
  const [copied, setCopied] = useState(false);

  useMagnetic(orbRef, 0.35);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.from(".contact__line-inner", {
        yPercent: 110,
        duration: 1.1,
        ease: "power4.out",
        stagger: 0.08,
        scrollTrigger: { trigger: ".contact__cta", start: "top 85%" },
      });
      gsap.from(".contact__orb-wrap", {
        scale: 0, rotation: -90, duration: 1.2, ease: "expo.out",
        scrollTrigger: { trigger: ".contact__cta", start: "top 80%" },
      });
      gsap.from(".contact__reveal", {
        autoAlpha: 0, y: 30, duration: 0.8, ease: "power3.out", stagger: 0.1,
        scrollTrigger: { trigger: ".contact__details", start: "top 90%" },
      });
      gsap.from(".cform__intro > *, .cform__form > *", {
        autoAlpha: 0, y: 28, duration: 0.8, ease: "power3.out", stagger: 0.06,
        scrollTrigger: { trigger: ".cform", start: "top 85%" },
      });
      gsap.from(".contact__wordmark span", {
        yPercent: 100, duration: 1.4, ease: "power4.out", stagger: 0.03,
        scrollTrigger: { trigger: ".contact__wordmark", start: "top 95%" },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  // The big CTA and the orb lead to the message form: unlike mailto links
  // they work on every device, with or without an email app set up.
  const toForm = (location) => (e) => {
    e.preventDefault();
    track("contact_click", { method: "form", location });
    scrollTo("#contact-form", { offset: -90 });
    setTimeout(() => document.getElementById("cf-name")?.focus({ preventScroll: true }), 1250);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      track("contact_click", { method: "copy_email", location: "details" });
    } catch (e) {
      window.location.href = `mailto:${site.email}`;
    }
  };

  return (
    <footer className="contact section" id="contact" ref={root}>
      <div className="contact__glow" aria-hidden="true" />
      <div className="container contact__inner">
        <span className="eyebrow contact__reveal">( Contact )</span>

        <div className="contact__hero">
          <a
            className="contact__cta"
            href="#contact-form"
            data-cursor-text="Write to me"
            data-cursor="hover"
            onClick={toForm("cta")}
          >
            <span className="contact__line"><span className="contact__line-inner">Let’s build</span></span>
            <span className="contact__line"><span className="contact__line-inner">something<em> ✦ </em>great</span></span>
          </a>

          <span className="magnetic contact__orb-wrap" ref={orbRef}>
            <a
              className="contact__orb"
              href="#contact-form"
              aria-label={`Send ${site.firstName} a message`}
              data-cursor="hover"
              onClick={toForm("orb")}
            >
              <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
                <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M7 17 17 7M8 7h9v9" />
              </svg>
            </a>
          </span>
        </div>

        <section className="cform" id="contact-form" aria-labelledby="cform-title">
          <div className="cform__intro">
            <span className="contact__label">( Send a message )</span>
            <h3 className="cform__title" id="cform-title">
              Have an idea?<br /><span>Let’s talk about it.</span>
            </h3>
            <p className="cform__note">
              Fill in the form and it lands straight in my inbox — or email{" "}
              <a href={`mailto:${site.email}`} data-cursor="hover">{site.email}</a>.
            </p>
          </div>
          <ContactForm />
        </section>

        <div className="contact__details">
          <div className="contact__block contact__reveal">
            <span className="contact__label">Email</span>
            <a href={`mailto:${site.email}`} className="contact__email" data-cursor="hover" onClick={() => track("contact_click", { method: "email", location: "details" })}>{site.email}</a>
            <button type="button" className="contact__copy" onClick={copyEmail} data-cursor="hover" aria-live="polite">
              {copied ? "Copied ✓" : "Copy address"}
            </button>
          </div>

          <div className="contact__block contact__reveal">
            <span className="contact__label">Socials</span>
            <ul className="contact__socials">
              {socials.map((s) => (
                <li key={s.label}>
                  <a href={s.url} target="_blank" rel="noreferrer" data-cursor="hover" onClick={() => track("social_click", { network: s.label })}>
                    <span>{s.label}</span>
                    <span className="contact__handle">{s.handle} ↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="contact__block contact__reveal">
            <span className="contact__label">Elsewhere</span>
            <ul className="contact__socials">
              <li><a href={site.resume} target="_blank" rel="noreferrer" data-cursor="hover" onClick={() => track("resume_click", { location: "contact" })}><span>Résumé</span><span className="contact__handle">PDF ↗</span></a></li>
              <li><button type="button" onClick={() => scrollTo("#home")} data-cursor="hover"><span>Back to top</span><span className="contact__handle">↑</span></button></li>
            </ul>
          </div>
        </div>

        <p className="contact__wordmark" aria-hidden="true">
          {site.name.split("").map((ch, i) => (
            <span key={i}>{ch === " " ? " " : ch}</span>
          ))}
        </p>

        <div className="contact__foot">
          <span>© {new Date().getFullYear()} {site.name} — {site.heroLines.join(" ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}</span>
          <span>Designed &amp; built by {site.firstName}</span>
          <span>{site.location} — {site.timezone}</span>
        </div>
      </div>
    </footer>
  );
}
