# Privacy Policy — GSC — Context Capture (Chrome extension)

Last updated: 2026-12-12

> 发布位置：`https://gsc.chordai.it.com/privacy`（Chrome Web Store 的 Privacy policy 字段要填这个公网 URL）。
> 发布前把两处占位替换掉：联系邮箱 `privacy@chordai.it.com`、日期。

## Summary

This extension has no server of its own. Everything you capture is sent **only** to the
GSC instance whose API address you enter in the extension settings. There is no analytics,
no telemetry, no advertising, and no third-party endpoint.

## What the extension handles

| Data | When | Where it goes |
|---|---|---|
| Current tab title and URL | Whenever the side panel is open | Displayed in the panel; sent only when you capture |
| Page text (readability extraction) | When you capture a whole page, or Auto Mode captures an allowed site | The GSC API address you configured |
| Selected text | Only when you capture a selection | The GSC API address you configured |
| Page URL only | When you capture a link | The GSC API address you configured |
| GSC API address, GSC web address, personal access token (PAT) | When you save Settings | `chrome.storage.local` on this device only |
| Capture history (titles, URLs, timestamps, result state) | After each capture | `chrome.storage.local` on this device only |
| Offline queue (captures staged while the API is unreachable) | While offline | `chrome.storage.local`; flushed to your API when it comes back |

The extension does not read your browsing history. It does not run on pages until you open
the side panel for a manual capture, or until you add a host to Auto Mode's allow list.

## What the extension never does

- No data is sent to the developer, to any analytics service, or to any third party.
- No credentials other than the PAT you paste are stored, and that PAT never leaves the
  browser except as an `Authorization: Bearer` header to the address you configured.
- No selling, sharing, or profiling of user data. Not used for advertising or credit checks.
- No reading of form fields, passwords, cookies, or tokens. Pages whose URL path looks like a
  login, auth, account, checkout or payment page are skipped entirely.

## Permissions and why they exist

| Permission | Why |
|---|---|
| `sidePanel` | The whole UI is a side panel; it needs the API to open it from the toolbar icon. |
| `storage` | Local settings, capture history, and the offline queue. |
| `tabs` | Read the active tab's title and URL so the panel can show which page you are on. |
| `scripting` | Inject the extraction script into the current tab when you ask for a capture. |
| `webNavigation` | Detect in-page (SPA) navigation so Auto Mode can see the new URL on allowed hosts. |
| Host access (optional, one origin at a time) | Requested only for the site you are capturing or the hosts you add to Auto Mode. The extension requests `<all_urls>` as an *optional* permission and never uses it without your per-site grant. |

## Data retention and deletion

- Local data lives in `chrome.storage.local`. Removing the extension deletes it.
  You can also clear it from the extension settings at any time.
- Data already sent to your GSC instance is governed by that instance. Delete it there
  (raw documents and contexts) or remove the GSC workspace itself.

## Children

The extension is a developer/research tool and is not directed at children under 13.

## Changes

Material changes to this policy will be published at the same URL with a new "Last updated" date.

## Contact

privacy@chordai.it.com
