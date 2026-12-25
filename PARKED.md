# PARKED — 2026-12-25

Hackathon lost; announcement published. Site stays live as portfolio at claimflow.rectorspace.com.

Stopped: all 6 `schedules` in vercel.json (snapshot, discovery, revisions, usage, retention, weekly). No local processes were running.

Restore: `cp vercel.json.parked-backup vercel.json` then redeploy with `vercel --prod`.

## API gate — 2026-12-25

All `/api/*` routes (including `/api/cron` and `/api/evidence`) are gated in `src/middleware.ts`, before the evidence rewrite and before any route handler, provider, or database call. Parked responses return `410` with `{"status":"parked","reason":"project parked — hackathon wind-down 2026-12-25"}` and `Content-Type: application/json`. The matcher no longer excludes `api/cron` or `api/evidence`, so the gate fires for every API path; page routes keep their existing nonce-CSP behavior. Override: set `API_PARKED=0` to re-enable the API surface (unset = parked). Pages stay live.
