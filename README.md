# SmartShox Build Tracker

Single-page tracker for the SmartShox controller build: project stage, where the hardware is, order/shipment status with tracking links, parts checklist and an activity log.

- `public/index.html` – the page (no build step)
- `functions/api/state.js` – Pages Function, stores everything as one JSON blob in Workers KV
- Anyone with the URL can **view**. Editing needs the edit key.

## Deploy (Cloudflare Workers, connected to Git)

The repo is a Worker with static assets: `src/worker.js` handles `/api/state`, everything else is served from `public/`.

1. **Storage & Databases → KV → Create** → name `shox` → copy its **ID**.
2. Paste the ID into `wrangler.jsonc` (`PASTE_KV_NAMESPACE_ID_HERE`) and commit. The push triggers a deploy.
3. Worker **Settings → Variables and Secrets → Add** → type **Secret**, name **`EDIT_KEY`**, value = your passphrase.
4. Open the site, tap **Unlock to edit**, enter the key. Your first edit saves the starting data to KV.

The KV binding lives in `wrangler.jsonc`, not the dashboard. Bindings added in the dashboard get overwritten on each deploy.

(`functions/api/state.js` is kept so the same repo still works as a Cloudflare **Pages** project, output dir `public`, with `SHOX` + `EDIT_KEY` set in the Pages dashboard.)

## Local test

```bash
echo 'EDIT_KEY="test"' > .dev.vars
npx wrangler dev
```

Opening `public/index.html` straight from disk runs in **local mode** (saves to the browser only).

## Notes
- Order cards build a tracking link from the carrier name (DHL, AusPost, StarTrack, FedEx, UPS, CouriersPlease; anything else → parcelsapp).
- Status/location changes and ticking parts are logged automatically in Activity.
- Two editors at once: if someone saved first you get their version reloaded instead of overwriting it.
- Edit key is held in the tab session only; **Lock** clears it.
