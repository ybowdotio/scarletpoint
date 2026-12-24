// This endpoint is public for anonymous activity only. It never returns individual IDs.
const allowed = new Set([
  "https://scarletpoint.com",
  "https://www.scarletpoint.com",
]);
const uuid =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const reportHash =
  "677ff74ae0dd0c7fdcd683e7636c4eef4a438b6dd2bb3bb19321601a31034c6f";
async function authorized(key: unknown) {
  if (typeof key !== "string" || !/^[a-f0-9]{64}$/.test(key)) return false;
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  );
  return Array.from(
    new Uint8Array(bytes),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("") === reportHash;
}
async function rpc(name: string, args: Record<string, unknown>) {
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const response = await fetch(
    Deno.env.get("SUPABASE_URL") + "/rest/v1/rpc/" + name,
    {
      method: "POST",
      headers: {
        apikey: secret,
        authorization: "Bearer " + secret,
        "content-type": "application/json",
      },
      body: JSON.stringify(args),
    },
  );
  if (!response.ok) throw new Error("Request failed");
  return response.status === 204 ? null : response.json();
}
Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (!allowed.has(origin)) return new Response(null, { status: 403 });
  const headers = {
    "access-control-allow-origin": origin,
    "vary": "Origin",
    "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "cache-control": "private, no-store",
    "content-type": "application/json",
  };
  const empty = (status: number) => new Response(null, { status, headers });
  if (req.method === "OPTIONS") return empty(204);
  if (req.method !== "POST") return empty(405);
  if (Number(req.headers.get("content-length")) > 1024) return empty(413);
  let data;
  try {
    const text = await req.text();
    if (text.length > 1024) return empty(413);
    data = JSON.parse(text);
  } catch {
    return empty(400);
  }
  if (!data || typeof data !== "object") return empty(400);
  const { kind, browser, id, watched, furthest, ended } = data;
  try {
    if (kind === "report") {
      if (!await authorized(data.key)) return empty(403);
      if (![1, 7, 30, 90, 0].includes(data.days)) return empty(400);
      const report = await rpc("scarlet_report", { p_days: data.days });
      return new Response(JSON.stringify(report), { headers });
    }
    if (req.headers.get("sec-gpc") === "1" || req.headers.get("dnt") === "1") {
      return empty(204);
    }
    if (
      (kind !== "visit" && kind !== "play") || typeof browser !== "string" ||
      !uuid.test(browser) ||
      typeof id !== "string" || !uuid.test(id) || typeof ended !== "boolean" ||
      !Number.isInteger(watched) || !Number.isInteger(furthest) ||
      watched < 0 || furthest < watched || furthest > 920 ||
      (kind === "visit" && (watched || furthest || ended))
    ) return empty(400);
    if (kind === "visit" && (data.landing != null || data.referral != null)) {
      if (
        ![
          "Home",
          "Film",
          "Hypothesis",
          "Blog",
          "Essay",
          "Book",
          "Author",
          "Other",
        ]
          .includes(data.landing) ||
        !["Direct or unknown", "AI assistant", "Search", "Other referral"]
          .includes(data.referral)
      ) return empty(400);
      await rpc("scarlet_visit", {
        p_id: id,
        p_browser: browser,
        p_landing: data.landing,
        p_referral: data.referral,
      });
      return empty(204);
    }
    await rpc("scarlet_record", {
      p_id: id,
      p_browser: browser,
      p_kind: kind,
      p_watched: watched,
      p_furthest: furthest,
      p_ended: ended,
    });
    return empty(204);
  } catch {
    return empty(503);
  }
});
