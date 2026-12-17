// Cloudflare Pages Function: /api/state
// GET  -> current tracker JSON (public, read-only)
// PUT  -> save tracker JSON (needs header X-Edit-Key matching env.EDIT_KEY)
// Bindings: KV namespace "SHOX", secret "EDIT_KEY"

const KEY = "state";
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export async function onRequestGet({ env }) {
  if (!env.SHOX) return json({ error: "KV binding SHOX missing" }, 500);
  const raw = await env.SHOX.get(KEY);
  return raw ? new Response(raw, { headers: { "content-type": "application/json", "cache-control": "no-store" } })
             : json({ empty: true });
}

export async function onRequestPut({ request, env }) {
  if (!env.SHOX) return json({ error: "KV binding SHOX missing" }, 500);
  if (!env.EDIT_KEY || request.headers.get("x-edit-key") !== env.EDIT_KEY)
    return json({ error: "bad key" }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  if (typeof body !== "object" || !body.project || !Array.isArray(body.orders))
    return json({ error: "bad shape" }, 400);

  // Simple optimistic lock: reject if someone else saved a newer version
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

// Check a key without saving (used by the Unlock button)
export async function onRequestPost({ request, env }) {
  const ok = !!env.EDIT_KEY && request.headers.get("x-edit-key") === env.EDIT_KEY;
  return json({ ok }, ok ? 200 : 401);
}
