import { useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "../../lib/gsap";
import { track } from "../../lib/analytics";
import { site } from "../../data/site";

/* Messages are delivered by FormSubmit (no account or API key needed). The
   very first submission sends a one-time activation email to site.email;
   after confirming it, every message arrives in that inbox.
   Set site.formEndpoint to use another service with the same JSON API. */
const ENDPOINT = site.formEndpoint || `https://formsubmit.co/ajax/${site.email}`;

const TOPICS = ["Freelance project", "Full-time role", "Collaboration", "Something else"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const EMPTY = { name: "", email: "", message: "", topic: "", _honey: "" };

function validate(v) {
  const e = {};
  if (!v.name.trim()) e.name = "Please tell me your name.";
  if (!EMAIL_RE.test(v.email.trim())) e.email = "That email doesn’t look right.";
  if (v.message.trim().length < 10) e.message = "A little more detail, please (10+ characters).";
  return e;
}

export default function ContactForm() {
  const formRef = useRef(null);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [sentTo, setSentTo] = useState("");

  const set = (key) => (e) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const shake = () => {
    if (prefersReducedMotion || !formRef.current) return;
    gsap.to(formRef.current, { keyframes: { x: [-8, 8, -5, 5, 0] }, duration: 0.45, ease: "power2.out" });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (status === "sending") return;
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) {
      shake();
      const first = formRef.current?.querySelector(`[name="${Object.keys(found)[0]}"]`);
      if (first) first.focus();
      return;
    }
    if (values._honey) { setStatus("sent"); return; } // bots fill the hidden field

    setStatus("sending");
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          topic: values.topic || "Not specified",
          message: values.message.trim(),
          _subject: `Portfolio message from ${values.name.trim()}${values.topic ? ` — ${values.topic}` : ""}`,
          _replyto: values.email.trim(),
          _template: "table",
          _captcha: "false",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || String(data.success) === "false") throw new Error(data.message || "Request failed");
      setSentTo(values.email.trim());
      setValues(EMPTY);
      setStatus("sent");
      track("contact_submit", { topic: values.topic || "none" });
    } catch (err) {
      setStatus("error");
      track("contact_submit_error", { reason: String(err.message).slice(0, 80) });
    }
  };

  const mailtoFallback = `mailto:${site.email}?subject=${encodeURIComponent(
    `Portfolio message${values.topic ? ` — ${values.topic}` : ""}`
  )}&body=${encodeURIComponent(`${values.message}\n\n— ${values.name}`)}`;

  if (status === "sent") {
    return (
      <div className="cform__done" role="status">
        <span className="cform__check" aria-hidden="true">
          <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
        </span>
        <h3 className="cform__done-title">Message sent.</h3>
        <p className="cform__done-text">
          Thanks for reaching out{sentTo ? <> — I’ll reply to <b>{sentTo}</b></> : null}.
        </p>
        <button type="button" className="btn btn--ghost" onClick={() => setStatus("idle")} data-cursor="hover">
          Send another
        </button>
      </div>
    );
  }

  const field = (key, label, props = {}, Tag = "input") => (
    <div className={`cform__field ${errors[key] ? "is-invalid" : ""} ${Tag === "textarea" ? "cform__field--area" : ""}`}>
      <Tag
        id={`cf-${key}`}
        name={key}
        className="cform__input"
        placeholder=" "
        value={values[key]}
        onChange={set(key)}
        aria-invalid={errors[key] ? "true" : undefined}
        aria-describedby={errors[key] ? `cf-${key}-err` : undefined}
        {...props}
      />
      <label htmlFor={`cf-${key}`} className="cform__label">{label}</label>
      <span className="cform__line" aria-hidden="true" />
      {errors[key] && <span className="cform__error" id={`cf-${key}-err`}>{errors[key]}</span>}
    </div>
  );

  return (
    <form className="cform__form" ref={formRef} onSubmit={submit} noValidate>
      <fieldset className="cform__topics">
        <legend className="cform__legend">I’m reaching out about</legend>
        {TOPICS.map((t) => (
          <label key={t} className={`cform__topic ${values.topic === t ? "is-on" : ""}`} data-cursor="hover">
            <input
              type="radio"
              name="topic"
              value={t}
              checked={values.topic === t}
              onChange={set("topic")}
              onClick={() => values.topic === t && setValues((v) => ({ ...v, topic: "" }))}
            />
            <span>{t}</span>
          </label>
        ))}
      </fieldset>

      <div className="cform__row">
        {field("name", "Your name", { type: "text", autoComplete: "name", maxLength: 80 })}
        {field("email", "Your email", { type: "email", autoComplete: "email", inputMode: "email", maxLength: 120 })}
      </div>
      {field("message", "Tell me about it", { rows: 5, maxLength: 3000 }, "textarea")}

      {/* Honeypot: hidden from people, irresistible to bots */}
      <input type="text" name="_honey" className="cform__honey" tabIndex={-1} autoComplete="off" value={values._honey} onChange={set("_honey")} aria-hidden="true" />

      <div className="cform__actions">
        <button type="submit" className={`btn btn--solid cform__submit ${status === "sending" ? "is-sending" : ""}`} disabled={status === "sending"} data-cursor="hover">
          <span>{status === "sending" ? "Sending…" : "Send message"}</span>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M4 12 20 4l-6 16-3-7-7-1Z" />
          </svg>
        </button>
        <span className="cform__count" aria-hidden="true">{values.message.length} / 3000</span>
      </div>

      {status === "error" && (
        <p className="cform__fail" role="alert">
          Couldn’t send that just now. <a href={mailtoFallback} data-cursor="hover">Email me directly instead ↗</a>
        </p>
      )}
    </form>
  );
}
