# GSC Browser Extension

Manifest V3 side-panel gateway between the browser and GSC.

Current: **Manual Capture + Auto Mode + Context Access**.

## Implemented

- Side Panel opened from the toolbar icon (no popup).
- Settings: GSC API base, GSC Web base, PAT. Stored in `chrome.storage.local` only.
- Connection probe against `GET /api/v1/items?limit=1`, with states: checking / connected / GSC 未启动 / Token 无效 / CORS 未配置.
- Current page title and hostname, with unsupported-URL handling.
- Manual capture: Page / Selection / Link, preview, optional multi-Context association, recent captures.
- Readability-based extraction in an injected content script; permission requested per domain.
- Local SHA-256 dedupe, `external_id` keyed by URL, `Idempotency-Key` on every write.
- Context Access: up to 5 recent contexts, up to 5 related resources, deep links into GSC.
- Auto Mode: exact-host allow/exclude, optional per-host default Context, active-tab whole-page capture.
- Auto safeguards: 2s debounce, 1-slot queue, 10/min token bucket, 429 `Retry-After`, password-field and sensitive-path skip.
- Visual language from the `/extension` prototype (option A): dark surface `#0f1115`, rounded
  cards `#1c222e`, `#0285FF` primary action, pink Auto Mode accent, colored status pills.
  Tokens live in `src/sidepanel/styles.css`; no component hardcodes a color.

## Setup

```bash
npm install
npm run check     # TypeScript
npm test          # Vitest
npm run build     # outputs dist/
```

Node 22+ required.

## Load in Chrome

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Load unpacked → select `dist/`.
4. Click the toolbar icon; the Side Panel opens.

## Configure

Open Settings from the panel header:

| Field | Default | Notes |
|---|---|---|
| GSC API | `http://127.0.0.1:8788` | Trailing slash is trimmed. |
| GSC Web | `http://localhost:5174` | Reserved for later deep links. |
| PAT | empty | `rw` scope; plaintext stored only in this browser. |

Create a PAT in GSC under Settings → Connections, or `POST /api/tokens` with `{ "name": "browser", "scope": "rw" }`.

## CORS

The API rejects unknown cross-origin requests. Add the extension ID as a full origin:

1. Copy the extension ID from `chrome://extensions`.
2. Append to GSC `.env.local`: `GSC_CORS_ORIGINS=chrome-extension://<ID>`. Keep any existing values, separated by commas.
3. Restart the GSC API.

Without this, the panel shows `CORS 未配置`. It never claims a successful connection.

## Scripts

| Command | Purpose |
|---|---|
| `npm run check` | Type check |
| `npm test` | Unit tests |
| `npm run build` | Production build |
| `npm run package` | check + test + build, then validate manifest and emit `release/gsc-extension-<version>.zip` |
| `npm run preview` | Render the real panel to a standalone HTML (`preview-dist/`) for screenshots |
| `npm run dev` | Watch build; reload the extension manually |

The packaging script fails loudly if the manifest version drifts from `package.json`, the
description exceeds 132 characters, an icon is missing or the wrong size, `side_panel` or the
service worker points at a non-existent file, an HTML page references a missing asset, or a
sourcemap sneaks into `dist/`. The zip puts `manifest.json` at its root, which is what CWS expects.

## Layout

```text
public/manifest.json      MV3 declaration
src/sidepanel/            Side Panel entry and styles
src/ui/                   Header, status dot, current page, settings
src/lib/                  Storage, probe, error labels, page helpers
src/background/           Toolbar → Side Panel behavior, auto capture triggers
src/auto/                 Auto Mode rules, scheduler, limiter, orchestrator
preview/                  Offline render harness (stubbed chrome.*, not shipped)
scripts/                  package.mjs, preview.mjs
tests/                    Vitest unit tests
docs/privacy-policy.md    Privacy policy copy to publish before CWS submission
```

## Limitations

- Auto Mode uses exact hostnames only, no wildcards; only the active tab is captured.
- Context Access is read-only; no context search, graph, or editing.
- No auth flow; PAT is entered manually.
- No GSC-side capture status endpoint; recent rows show local results only.
- Store listing is not submitted yet: screenshots (1280×800), promo tile, and the hosted privacy
  page are still pending. Publishing needs a real GSC instance with real data.

## Documents

- `INIT_PLAN.md` — repository audit, boundaries, contract gaps, phase map.
- `PHASE_1_EXEC_PLAN.md` — Phase 1 task cards and acceptance criteria.
- `PHASE_2_EXEC_PLAN.md` — Manual Capture task cards, decision gate, F2.0 record.
- `PHASE_3_EXEC_PLAN.md` — Auto Mode plan and execution record.
- `PHASE_4_EXEC_PLAN.md` — Context Access task cards and acceptance criteria.
- `Sprint Plan/` — current roadmap (read `05-MASTER-PLAN.md` first).
- `VISUAL_DESIGN_GUIDE.md` — visual direction; revision section holds the implemented tokens.
- `docs/privacy-policy.md` — privacy policy text for the CWS listing.
