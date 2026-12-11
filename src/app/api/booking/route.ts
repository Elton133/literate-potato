import { Resend } from "resend";
import { contact } from "@/content/site";

/**
 * POST /api/booking — sends a booking enquiry to Craig's inbox via Resend.
 *
 * Environment (server-only — never NEXT_PUBLIC_):
 *   RESEND_API_KEY       your Resend API key
 *   BOOKINGS_TO_EMAIL    the inbox enquiries go to
 *   BOOKINGS_FROM_EMAIL  optional sender, e.g. "Craig Osae <bookings@craigosae.com>"
 *                        (needs craigosae.com verified in Resend → Domains)
 */

const MAX = { name: 120, reach: 200, when: 200, message: 5000 };

// Best-effort rate limit: 5 enquiries per visitor per 10 minutes.
// (Per server instance — enough to blunt a spam burst.)
const hits = new Map<string, number[]>();
const WINDOW = 10 * 60 * 1000;
const LIMIT = 5;
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > LIMIT;
}

const json = (body: unknown, status = 200) => Response.json(body, { status });
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(request: Request) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.BOOKINGS_TO_EMAIL;
  if (!key || !to) return json({ ok: false, error: "not-configured" }, 503);

  let data: Record<string, unknown>;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, error: "bad-request" }, 400);
  }

  // Honeypot: real visitors never see or fill this field.
  if (typeof data.website === "string" && data.website.trim() !== "") return json({ ok: true });

  const str = (k: keyof typeof MAX) => (typeof data[k] === "string" ? (data[k] as string).trim() : "");
  const name = str("name");
  const reach = str("reach");
  const when = str("when");
  const message = str("message");
  const type = contact.enquiryTypes.includes(String(data.type)) ? String(data.type) : "Other";

  if (!name || !reach || !message) return json({ ok: false, error: "missing-fields" }, 400);
  if (name.length > MAX.name || reach.length > MAX.reach || when.length > MAX.when || message.length > MAX.message) {
    return json({ ok: false, error: "too-long" }, 400);
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return json({ ok: false, error: "rate-limited" }, 429);

  const subject = `${type} — ${name}`;
  const rows: [string, string][] = [
    ["Enquiry", type],
    ["Name", name],
    ["Reach", reach],
    ...(when ? ([["Date / location", when]] as [string, string][]) : []),
  ];
  const text = `${rows.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${message}\n\n— sent from craigosae.com`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#080808">
  <table style="border-collapse:collapse;margin-bottom:16px">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:2px 16px 2px 0;color:#666">${escape(k)}</td><td style="padding:2px 0"><strong>${escape(v)}</strong></td></tr>`,
    )
    .join("")}</table>
  <p style="white-space:pre-wrap;margin:0 0 24px">${escape(message)}</p>
  <p style="color:#999;font-size:12px;margin:0">Sent from the booking form on craigosae.com</p>
</div>`;

  const resend = new Resend(key);
  const DEFAULT_FROM = "Craig Osae Website <onboarding@resend.dev>";
  const customFrom = process.env.BOOKINGS_FROM_EMAIL?.trim();
  const send = (from: string) =>
    resend.emails.send({
      from,
      to: [to],
      subject,
      text,
      html,
      ...(isEmail(reach) ? { replyTo: reach } : {}),
    });

  let { error } = await send(customFrom || DEFAULT_FROM);

  // A custom sender only works once its domain is verified in Resend
  // (Resend → Domains). Until then, retry once from Resend's default sender
  // so the enquiry still arrives (Resend only delivers that to the inbox
  // the Resend account was created with).
  if (error && customFrom) {
    console.error("[booking] custom sender refused — retrying with default sender:", error);
    ({ error } = await send(DEFAULT_FROM));
  }

  if (error) {
    console.error("[booking] Resend error:", error);
    // `reason` is Resend's error type (e.g. validation_error, invalid_api_key):
    // enough to diagnose from the browser, without exposing configuration.
    return json({ ok: false, error: "send-failed", reason: error.name ?? "unknown" }, 502);
  }
  return json({ ok: true });
}
