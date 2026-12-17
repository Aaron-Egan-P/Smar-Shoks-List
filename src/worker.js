// Cloudflare Worker entry: serves /api/state, everything else falls through to static assets in /public
// Bindings: ASSETS (static assets), SHOX (KV namespace), EDIT_KEY (secret)

const KEY = "state";
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

async function api(request, env) {
  if (!env.SHOX) return json({ error: "KV binding SHOX missing" }, 500);
  const key = request.headers.get("x-edit-key");
  const authed = !!env.EDIT_KEY && key === env.EDIT_KEY;

  if (request.method === "GET") {
    const raw = await env.SHOX.get(KEY);
    return raw
      ? new Response(raw, { headers: { "content-type": "application/json", "cache-control": "no-store" } })
      : json({ empty: true });
  }

  if (request.method === "POST") return json({ ok: authed }, authed ? 200 : 401);

  if (request.method === "PUT") {
    if (!authed) return json({ error: "bad key" }, 401);
    let body;
    try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
    if (typeof body !== "object" || !body.project || !Array.isArray(body.orders))
      return json({ error: "bad shape" }, 400);
    const cur = await env.SHOX.get(KEY, "json");
    if (cur && typeof body.version === "number" && cur.version > body.version)
      return json({ error: "conflict", current: cur }, 409);
    body.version = (cur?.version || 0) + 1;
    body.updatedAt = new Date().toISOString();
    const s = JSON.stringify(body);
    if (s.length > 1_000_000) return json({ error: "too big" }, 413);
    await env.SHOX.put(KEY, s);
    return json({ ok: true, version: body.version, updatedAt: body.updatedAt });
  }

  return json({ error: "method not allowed" }, 405);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/state") return api(request, env);
    return env.ASSETS.fetch(request);
  },
};
