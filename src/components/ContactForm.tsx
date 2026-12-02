"use client";

import { useState, type FormEvent } from "react";
import { artist, contact, socials } from "@/content/site";
import styles from "./sections/Contact.module.css";

type State = "idle" | "sending" | "sent" | "error";
type Channel = "send" | "whatsapp" | "mailto";

const ERRORS: Record<string, string> = {
  "rate-limited": "That's a few messages in a short time — please try again in a few minutes.",
  "missing-fields": "Please fill in your name, how to reach you and a message.",
  "too-long": "That message is a little long — please shorten it.",
};

/**
 * Bookings form.
 *  · "Send enquiry"     — delivered straight to Craig's inbox via Resend (/api/booking).
 *                         Shown when the server has RESEND_API_KEY + BOOKINGS_TO_EMAIL.
 *  · "Send on WhatsApp" — opens a chat with `contact.whatsapp`, message pre-written.
 *  · mail-app fallback  — only if Resend isn't set up but `contact.email` is.
 */
export function ContactForm({ emailReady }: { emailReady: boolean }) {
  const [type, setType] = useState(contact.enquiryTypes[0]);
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState<string | null>(null);
  const [handedOff, setHandedOff] = useState<Channel | null>(null);

  const instagram = socials.find((s) => s.label === "Instagram")?.url ?? null;
  const hasWhatsApp = Boolean(contact.whatsapp);
  const mailtoFallback = !emailReady && Boolean(contact.email);
  const ready = emailReady || hasWhatsApp || mailtoFallback;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const channel = (submitter?.value as Channel) || (emailReady ? "send" : hasWhatsApp ? "whatsapp" : "mailto");

    const f = new FormData(form);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    const payload = {
      type,
      name: get("name"),
      reach: get("reach"),
      when: get("when"),
      message: get("message"),
      website: get("website"), // honeypot
    };

    if (channel === "send") {
      setState("sending");
      setError(null);
      try {
        const res = await fetch("/api/booking", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (res.ok && out.ok) {
          setState("sent");
          form.reset();
          setType(contact.enquiryTypes[0]);
        } else {
          setState("error");
          setError(ERRORS[out.error ?? ""] ?? null);
        }
      } catch {
        setState("error");
      }
      return;
    }

    // Hand-off channels: open WhatsApp or the visitor's mail app, pre-written.
    const subject = `${type} — ${payload.name}`;
    const body = [
      "Hello Craig,",
      "",
      payload.message,
      "",
      `— ${payload.name}`,
      `Enquiry: ${type}`,
      payload.when ? `Date / location: ${payload.when}` : null,
      `Reach me at: ${payload.reach}`,
      "(sent from craigosae.com)",
    ]
      .filter((l) => l !== null)
      .join("\n");

    if (channel === "whatsapp" && contact.whatsapp) {
      window.open(
        `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(`*${subject}*\n\n${body}`)}`,
        "_blank",
        "noopener,noreferrer",
      );
    } else if (contact.email) {
      window.location.href = `mailto:${contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
    setHandedOff(channel);
  }

  if (state === "sent") {
    return (
      <div className={styles.sent} role="status">
        <p className={`display ${styles.sentTitle}`}>Sent.</p>
        <p className={styles.sentText}>
          Thank you — your message is with Craig and his team. You’ll hear back at the address you gave.
        </p>
        <button type="button" className={`meta ${styles.again}`} onClick={() => setState("idle")}>
          Send another message
        </button>
      </div>
    );
  }

  const busy = state === "sending";

  return (
    <form className={styles.form} onSubmit={submit} aria-busy={busy}>
      <fieldset className={styles.types} disabled={busy}>
        <legend className="meta">Nature of enquiry</legend>
        {contact.enquiryTypes.map((t) => (
          <label key={t} className={styles.type}>
            <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} />
            <span>{t}</span>
          </label>
        ))}
      </fieldset>

      <div className={styles.row}>
        <label className={styles.field}>
          <span className="meta">Name</span>
          <input name="name" required maxLength={120} autoComplete="name" disabled={busy} />
        </label>
        <label className={styles.field}>
          <span className="meta">Your email or phone</span>
          <input name="reach" required maxLength={200} autoComplete="email" inputMode="email" disabled={busy} />
        </label>
      </div>

      <label className={styles.field}>
        <span className="meta">Date &amp; location (if an event)</span>
        <input name="when" maxLength={200} disabled={busy} />
      </label>

      <label className={styles.field}>
        <span className="meta">Message</span>
        <textarea name="message" rows={4} required maxLength={5000} disabled={busy} />
      </label>

      {/* honeypot — hidden from people and screen readers; bots fill it in */}
      <div className={styles.trap} aria-hidden>
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className={styles.submitRow}>
        {ready ? (
          <span className={styles.actions}>
            {emailReady && (
              <button type="submit" name="channel" value="send" className={styles.submit} disabled={busy}>
                {busy ? "Sending…" : "Send enquiry"}
              </button>
            )}
            {hasWhatsApp && (
              <button
                type="submit"
                name="channel"
                value="whatsapp"
                className={`${styles.submit} ${emailReady ? styles.secondary : ""}`}
                disabled={busy}
              >
                Send on WhatsApp
              </button>
            )}
            {mailtoFallback && (
              <button type="submit" name="channel" value="mailto" className={styles.submit}>
                Send by email
              </button>
            )}
          </span>
        ) : (
          <button type="submit" className={styles.submit} disabled>
            Send enquiry
          </button>
        )}

        <p className="meta" role="status" aria-live="polite">
          {!ready ? (
            <>
              Bookings inbox opening soon — message{" "}
              {instagram ? (
                <a href={instagram} target="_blank" rel="noopener noreferrer" className={styles.inline}>
                  {artist.handle} on Instagram
                </a>
              ) : (
                artist.handle
              )}{" "}
              in the meantime.
            </>
          ) : state === "error" ? (
            <span className={styles.err}>
              {error ?? "Something went wrong sending that."}{" "}
              {instagram && !error && (
                <>
                  Please try again, or message{" "}
                  <a href={instagram} target="_blank" rel="noopener noreferrer" className={styles.inline}>
                    {artist.handle} on Instagram
                  </a>
                  .
                </>
              )}
            </span>
          ) : handedOff === "whatsapp" ? (
            "WhatsApp should now be open with your message ready — just press send."
          ) : handedOff === "mailto" ? (
            "Your mail app should now be open with your message ready — just press send."
          ) : emailReady ? (
            "Goes straight to Craig’s inbox."
          ) : (
            "Your message opens ready to send."
          )}
        </p>
      </div>
    </form>
  );
}
