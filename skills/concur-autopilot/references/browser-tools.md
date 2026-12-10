# Browser tools: which one, and how to run concur.js through it

`concur.js` is plain page JavaScript. Any tool that can (a) open a page, (b) evaluate JavaScript in it and return the result, and (c) put a local file on a file input can run the whole workflow. Tools differ only in how you send the script and how you upload.

## Choose

1. **agent-browser** if `agent-browser --version` works. It drives a real Chrome with a persistent profile, uploads files by path, and keeps the session across commands. Read its own guide once with `agent-browser skills get core`.
2. **The browser your agent harness provides** (Claude in Chrome, a built-in browser pane, or similar) if agent-browser is missing and cannot be installed. Check it has a JavaScript-evaluation tool.
3. **Click-only tools** (screenshot + click, no JS): follow the same workflow by hand using the selectors and URLs in `concur-ui.md`. Slower, still works.

Don't install Node, Python or browsers to get option 1 on a machine where the user can't install software; go to option 2.

## agent-browser

Use one named session and a profile folder that survives runs, so sign-in persists:

| | Windows (PowerShell) | macOS / Linux |
|---|---|---|
| profile | `$env:USERPROFILE\.concur-autopilot\browser-profile` | `~/.concur-autopilot/browser-profile` |

```powershell
# --idle-timeout 0: sign-in may wait on the user. Use the flag: it overrides a
# config file's idleTimeout, while the AGENT_BROWSER_IDLE_TIMEOUT_MS variable doesn't.
agent-browser --session concur --headed --idle-timeout 0 --profile "$env:USERPROFILE\.concur-autopilot\browser-profile" open https://<host>.concursolutions.com/
```

`--headed` matters: the user may need to see the window (SSO, a code to type). Close only your own session at the end: `agent-browser --session concur close` (never `close --all`, it kills other agents' browsers).

**Run a helper** — send the library plus one call:

```powershell
# Windows: base64 keeps Chinese text intact under any console code page.
# -ExecutionPolicy Bypass: Windows blocks .ps1 files by default, and files
# unpacked from a download are blocked even under RemoteSigned.
powershell -NoProfile -ExecutionPolicy Bypass -File "<skill>\scripts\concur.ps1" 'concur.report()'
```

```bash
# macOS / Linux
{ cat "<skill>/scripts/concur.js"; echo 'concur.report()'; } | agent-browser --session concur eval --stdin
```

`concur.ps1` passes the script on the command line (`eval -b`); Windows caps a command line at ~32,000 characters, which the library fits with room to spare. If it ever outgrows that, pipe it with `--stdin` after setting `$OutputEncoding = [Text.UTF8Encoding]::new()`.

**Upload**: `agent-browser --session concur upload '[data-nuiexp="upload-receipt"]' "C:\path\invoice.pdf"`.

**Wait** after anything that navigates: `agent-browser --session concur wait '[data-nuiexp="field-transactionAmount"]'` (or another element you expect), then call the next helper.

## Harness browser with a JavaScript tool

- Read `scripts/concur.js` and paste its full text, followed by the call, into the JS tool. The library stays loaded until the page fully reloads, so afterwards call `concur.x()` alone; check with `typeof concur` and re-paste after `newReport`/`openReport`/`newExpense`, which reload the page.
- **Upload with the tool's own file-upload action** if it has one (e.g. a `file_upload` tool taking a local path and an element).
- **No upload action**: get the file as base64 (PowerShell `[Convert]::ToBase64String([IO.File]::ReadAllBytes('<path>'))`, macOS `base64 -i <path>`) and call `concur.attachBase64(selector, fileName, base64, mime)` — `mime` defaults to `application/pdf`; pass `image/jpeg` or `image/png` for photos. This puts a real file on Concur's input (tested). The base64 travels through the tool call, so it suits receipts under ~1 MB; for larger ones, ask the user to drag the file onto the receipt panel.
