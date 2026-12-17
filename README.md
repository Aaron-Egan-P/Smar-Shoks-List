# SmartShox Build Tracker

Single-page tracker for the SmartShox controller build: project stage, where the hardware is, order/shipment status with tracking links, parts checklist and an activity log.

- `public/index.html` – the page (no build step)
- `functions/api/state.js` – Pages Function, stores everything as one JSON blob in Workers KV
- Anyone with the URL can **view**. Editing needs the edit key.

## Deploy on Cloudflare Pages (dashboard)

1. **Workers & Pages → Create → Pages → Connect to Git** → pick `Aaron-Egan-P/smar-shoks-list`.
2. Build settings: Framework **None**, build command **blank**, output directory **`public`**. Deploy.
3. **Workers & Pages → KV → Create namespace** → name it `shox`.
4. Project **Settings → Bindings → Add → KV namespace**: variable name **`SHOX`**, namespace `shox`.
5. Project **Settings → Variables and Secrets → Add** (type *Secret*): **`EDIT_KEY`** = whatever passphrase you want.
6. **Deployments → Retry deployment** so the binding + secret take effect.
7. Open the site, tap **Unlock to edit**, enter the key. First edit saves the seeded data to KV.

(`wrangler.toml.example` is only for CLI deploys: copy it to `wrangler.toml` and add your KV id. Leave it as .example for dashboard deploys – a wrangler.toml with a placeholder id would override the dashboard bindings and break the build.)

## CLI alternative

```bash
cp wrangler.toml.example wrangler.toml
npx wrangler kv namespace create SHOX        # paste id into wrangler.toml
npx wrangler pages project create smar-shoks-list
npx wrangler pages secret put EDIT_KEY --project-name smar-shoks-list
npx wrangler pages deploy
```

## Local test

```bash
echo 'EDIT_KEY="test"' > .dev.vars
npx wrangler pages dev public --kv SHOX
```

Opening `public/index.html` straight from disk runs in **local mode** (saves to the browser only).

## Notes
- Order cards build a tracking link from the carrier name (DHL, AusPost, StarTrack, FedEx, UPS, CouriersPlease; anything else → parcelsapp).
- Status/location changes and ticking parts are logged automatically in Activity.
- Two editors at once: if someone saved first you get their version reloaded instead of overwriting it.
- Edit key is held in the tab session only; **Lock** clears it.
