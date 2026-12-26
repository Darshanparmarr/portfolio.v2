import { useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "../../lib/gsap";
import { track } from "../../lib/analytics";
import { site } from "../../data/site";

/* Messages are delivered by FormSubmit (no account or API key needed).
   site.formEndpoint holds the activated FormSubmit alias, which keeps the
   inbox address out of the request; without it the form falls back to
   posting to site.email (which triggers FormSubmit's activation email). */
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
  const submission = useRef(0); // latest submit; stale failures are ignored
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sent | error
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
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) {
      shake();
      const first = formRef.current?.querySelector(`[name="${Object.keys(found)[0]}"]`);
      if (first) first.focus();
      return;
    }
    if (values._honey) { setStatus("sent"); return; } // bots fill the hidden field

    // FormSubmit can take several seconds to answer, so the visitor never
    // waits on it: the success screen shows instantly and delivery finishes
    // in the background. `keepalive` lets the request complete even if they
    // leave the page. If delivery fails, their message is put back into the
    // form with the error and the email fallback.
    const saved = values;
    const id = ++submission.current;
    const body = new FormData(); // a "simple" CORS request: no preflight round trip
    body.append("name", saved.name.trim());
    body.append("email", saved.email.trim());
    body.append("topic", saved.topic || "Not specified");
    body.append("message", saved.message.trim());
    body.append("_subject", `Portfolio message from ${saved.name.trim()}${saved.topic ? ` — ${saved.topic}` : ""}`);
    body.append("_replyto", saved.email.trim());
    body.append("_template", "table");
    body.append("_captcha", "false");

    const delivery = fetch(ENDPOINT, {
      method: "POST",
      headers: { Accept: "application/json" },
      body,
      keepalive: true,
    }).then(async (res) => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok || String(data.success) === "false") throw new Error(data.message || `HTTP ${res.status}`);
    });

    // Confirm immediately — no waiting on the network.
    setSentTo(saved.email.trim());
    setValues(EMPTY);
    setErrors({});
    setStatus("sent");

    try {
      await delivery;
      track("contact_submit", { topic: saved.topic || "none" });
    } catch (error) {
      track("contact_submit_error", { reason: String(error.message).slice(0, 80) });
      // Only surface it if the visitor hasn't started another message since.
      if (submission.current !== id) return;
      setValues(saved);
      setStatus("error");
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
        <button type="button" className="btn btn--ghost" onClick={() => { submission.current += 1; setStatus("idle"); }} data-cursor="hover">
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
        <button type="submit" className="btn btn--solid cform__submit" data-cursor="hover">
          <span>Send message</span>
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
