// Serves the contact form endpoint. Every other request is answered by the static assets in ./public.

const RECIPIENT = "ernst.weinzierl@t-online.de";
const SENDER = { email: "kontakt@sachverstaendiger-weinzierl.de", name: "Website sachverstaendiger-weinzierl.de" };

const LIMITS = { Vorname: 100, Nachname: 100, Email: 254, Telefon: 50, Nachricht: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") {
      if (request.method !== "POST") {
        return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
      }
      return handleContact(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

async function handleContact(request, env) {
  // The page sends via fetch and wants JSON. Without JavaScript the browser posts the form normally,
  // so answer with a redirect back to the contact section instead.
  const wantsJson = (request.headers.get("Accept") || "").includes("application/json");
  const reply = (ok, status, error) =>
    wantsJson
      ? Response.json(ok ? { ok: true } : { ok: false, error }, { status })
      : Response.redirect(new URL(`/?kontakt=${ok ? "gesendet" : "fehler"}#Kontakt`, request.url), 303);

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(false, 400, "invalid_body");
  }

  const field = (name) => String(form.get(name) ?? "").trim();
  const data = {};
  for (const [name, max] of Object.entries(LIMITS)) {
    data[name] = field(name);
    if (data[name].length > max) return reply(false, 400, "too_long");
  }

  // Bots fill in the hidden "website" field; pretend success so they don't retry.
  if (field("website")) return reply(true, 200);

  if (!data.Vorname || !data.Nachname || !EMAIL_RE.test(data.Email) || !form.get("checkbox")) {
    return reply(false, 400, "invalid_fields");
  }

  const name = `${data.Vorname} ${data.Nachname}`.replace(/[\r\n]+/g, " ");
  const text = [
    "Neue Nachricht über das Kontaktformular auf sachverstaendiger-weinzierl.de",
    "",
    `Name:     ${name}`,
    `E-Mail:   ${data.Email}`,
    `Telefon:  ${data.Telefon || "-"}`,
    "",
    "Nachricht:",
    data.Nachricht || "-",
    "",
    "--",
    "Auf diese E-Mail antworten, um direkt an den Absender zu schreiben.",
  ].join("\n");

  try {
    await env.EMAIL.send({
      to: RECIPIENT,
      from: SENDER,
      replyTo: { email: data.Email, name },
      subject: `Kontaktanfrage von ${name}`,
      text,
    });
  } catch (err) {
    console.error("contact form send failed", err?.code ?? "", err?.message ?? err);
    return reply(false, 502, "send_failed");
  }

  return reply(true, 200);
}
