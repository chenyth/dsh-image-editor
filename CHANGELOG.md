# Changelog

## 0.2.2

- Support DSH 0.4 from `0.4.0-rc.1` while retaining the previous 0.2 and 0.3 ranges.
- Detect an existing Shenhuo connection even when the host exposes only `run_code`. Keep the external browser and local PSD delivery flow.
- Document how to discover newly authorized tools on the next model step in program mode.

## 0.2.1

- Support DSH 0.3 starting with 0.3.0-rc.4. Use a new Standard session to access layer tools.
- Use the current tool registry to detect older, unshared connections. Keep support for DSH 0.2 and shared Image Designer OAuth.
- Resolve uploads and PSD downloads against the current local workspace and reject remote transfers.

## 0.2.0 — 2026-11-03

- Release the verified MCP layer workflow with personal OAuth, optional Image Designer 0.1.3 connection reuse, confirmed credit quotes, task recovery, and PSD delivery.
- Open official editor links in the external default browser, including links returned in DSH chat.
- Verify paid document separation, web editing and saved-revision PSD delivery on macOS DSH 0.2.1-rc.5. Ship readable client source and a prebuilt browser bundle.

## 0.2.0-dev.2 — 2026-11-03

- Open clean official editor document links in the default browser even when DSH routes ordinary chat links to its sidebar; preserve all unrelated link preferences.
- Clarify that transfer ticket expiry does not describe asset retention.
- Complete the paid separation, web save/reload and revised-document PSD acceptance on macOS DSH.

## 0.2.0-dev.1 — 2026-11-03

- Add personal OAuth and optional owner-managed Image Designer connection reuse.
- Implement MCP image upload, confirmed quotes, layer separation, typed task recovery and document delivery.
- Add independent and one-step PSD export/download, bounded polling and verified local files without overwriting existing files.
- Bundle the full runtime Skill; keep editing in the default browser.

## 0.1.0-dev.6 — 2026-11-02

- Correct launch guidance to the verified Settings → General → Edit shortcuts entry; the registered action is a configurable shortcut, not a command-palette contribution.
- Verify the footer button opens the logged-in website in the external default browser on macOS DSH 0.2.1-rc.5.

## 0.1.0-dev.5 — 2026-11-02

- Open the existing online editor in the system default browser from a left-sidebar launcher or command palette.
- Remove the embedded editor tab, WebView lifecycle and document checkpoint storage from the runtime.
- Update Chinese and English metadata, tool guidance and documentation; editing and downloads use the existing website.
- Retain earlier WebView and download-bridge findings as historical evidence only.

## 0.1.0-dev.4 — 2026-11-02

- Embed the existing online Shenhuo editor in a dedicated DSH sidebar WebView without an address bar or navigation toolbar.
- Add localized tab and command entries, host-controlled guest lifecycle, clean document checkpoints, loading recovery and an external-browser export menu.
- Offer an expansion action for narrow panes and preserve the website's desktop canvas layout while resizing.
- Publish readable client source and a reproducible lazy-CJS build without bundling editor algorithms or credentials.
- Validate macOS upload, manual text editing, cloud save, tab switching and reopening a saved document in DSH 0.2.1-rc.5.
- Fix list-slot registration discovered in the first local candidate; cover the client registration contract and rejected-navigation recovery.
- Document the host's download restriction and nonpersistent guest login. This remains a local development preview, not a marketplace release.

## 0.0.1 — 2026-10-31

- Initialize the native DSH plugin, localized metadata and official transparent red flame icon.
- Add a read-only development status tool, host contract checks and CI.
- Document the editor integration boundaries and roadmap. Editing is not available in this version.
