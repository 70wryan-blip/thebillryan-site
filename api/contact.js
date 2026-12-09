// Vercel function: emails a form submission to Bill through Resend.
// Environment variables (set in Vercel, never in code):
//   RESEND_API_KEY  the Resend key for thebillryan
//   CONTACT_TO      where submissions go
//   CONTACT_FROM    a sender on a verified Resend domain, e.g. "thebillryan.com <site@family.thebillryan.com>"
//   APP_SUPABASE_URL, APP_SUPABASE_PUBLISHABLE_KEY  (optional) The Bill Ryan app's database, the same two values
//                   as the app's VITE_ settings. With them, AOW waitlist sign-ups are also saved to the
//                   aow_waitlist table (app supabase/011_aow_waitlist.sql). The key can only add a sign-up.
const LIMIT = 4000;
const clean = (v) => String(v ?? "").slice(0, LIMIT).trim();

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (clean(body.website)) return res.status(200).json({ ok: true }); // honeypot: quietly drop bots
  const email = clean(body.email);
  if (!clean(body.name) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Name and a valid email are required." });
  }
  const kind = clean(body.kind) || "Website message";

  // AOW waitlist (thebillryan.com/the-work): save the sign-up too, so January 5 can reach everyone.
  let saved = null;
  if (kind === "AOW resources waitlist" && process.env.APP_SUPABASE_URL && process.env.APP_SUPABASE_PUBLISHABLE_KEY) {
    try {
      const k = process.env.APP_SUPABASE_PUBLISHABLE_KEY;
      const s = await fetch(`${process.env.APP_SUPABASE_URL}/rest/v1/rpc/join_aow_waitlist`, {
        method: "POST",
        headers: { apikey: k, Authorization: `Bearer ${k}`, "Content-Type": "application/json" },
        body: JSON.stringify({ p_name: clean(body.name), p_email: email, p_source: "the-work" }),
      });
      saved = s.ok;
      if (!s.ok) console.error("aow_waitlist save failed", s.status, await s.text());
    } catch (e) { saved = false; console.error("aow_waitlist save failed", e); }
  }
  const lines = Object.entries(body)
    .filter(([k]) => !["kind", "website"].includes(k))
    .map(([k, v]) => `${k}: ${clean(v)}`)
    .join("\n");

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM,
      to: [process.env.CONTACT_TO],
      reply_to: email,
      subject: `${kind}: ${clean(body.name)}`,
      text: `${kind}\n\n${lines}${saved === true ? "\n\nSaved to the AOW waitlist." : saved === false ? "\n\nNOT saved to the AOW waitlist (database error); add this person by hand." : ""}\n\nSent from thebillryan.com`,
    }),
  });
  if (!r.ok && !saved) return res.status(502).json({ error: "Email service error" });
  return res.status(200).json({ ok: true });
}
