# GSC Browser Extension

Manifest V3 side-panel gateway between the browser and GSC.

Current stage: **Phase 1 — Extension Foundation**. No capture, Auto Mode, or Context access yet.

## Implemented

- Side Panel opened from the toolbar icon (no popup).
- Settings: GSC API base, GSC Web base, PAT. Stored in `chrome.storage.local` only.
- Connection probe against `GET /api/v1/items?limit=1`, with states: checking / connected / GSC 未启动 / Token 无效 / CORS 未配置.
- Current page title and hostname, with unsupported-URL handling.
- Visual tokens from `VISUAL_DESIGN_GUIDE.md`: monochrome, 1px borders, single column, no cards.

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
| `npm run dev` | Watch build; reload the extension manually |

## Layout

```text
public/manifest.json      MV3 declaration
src/sidepanel/            Side Panel entry and styles
src/ui/                   Header, status dot, current page, settings
src/lib/                  Storage, probe, error labels, page helpers
src/background/           Toolbar → Side Panel behavior
tests/                    Vitest unit tests
```

## Limitations

- No page/selection/link capture, no GSC writes.
- No Context list, no Auto Mode, no host permissions.
- No auth flow; PAT is entered manually.
- GSC API contract gaps for capture are documented in `INIT_PLAN.md`; no mocked success is shown as real integration.

## Documents

- `INIT_PLAN.md` — repository audit, boundaries, contract gaps, phase map.
- `PHASE_1_EXEC_PLAN.md` — Phase 1 task cards and acceptance criteria.
- `VISUAL_DESIGN_GUIDE.md` — visual direction.
