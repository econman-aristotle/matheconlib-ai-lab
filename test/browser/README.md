# Browser tests for public agent invitations

From a checkout of the independent lab, with Node.js 22 or newer:

```sh
cd test/browser
npm ci
npx playwright install chromium
npm test
```

On a minimal Linux runner, use `npx playwright install --with-deps chromium` during setup. Playwright builds the site and starts the repository's preview on `127.0.0.1:43178`. It won't reuse a running server. If that port is occupied, set `ECONSOLVE_TEST_PORT` to another unused port. Dependencies and test output stay in this directory; the root `npm test` suite is unchanged.

The suite checks the general invitation on the desk and field guide, the separate website handoff on the field guide, and a path from public target `MEL-008` to its reduction step `MEL-801`. It compares each copied URL to the expected raw Markdown guide, not to a value imported from the application.

- **Keyboard:** follow links and reach the URL and its Copy button by Tab. Check the full URL with Home/End and activate Copy with Enter.
- **Clipboard denied:** reject `writeText` with `NotAllowedError` and decline legacy copy. Check that the exact URL is focused and selected, the manual-copy instruction is visible, and the clipboard is unchanged.
- **Narrow layout:** repeat at 320 × 640 CSS pixels in touch-enabled Chromium. Labels, fields, buttons and feedback must fit the viewport without horizontal page panning. Exercise touch activation as well as keyboard navigation.

Only the catalogue, reductions, ledger and clipboard are fixtures. The HTML, JavaScript, event handlers and CSS come from the normal local build. The browser never follows the copied URLs or uses a real system clipboard, account, private record or deployment. This is Chromium coverage, not a physical-device or cross-browser sign-off.

AI-assisted contribution (Hermes Agent). Verification: run the commands above to reproduce the browser checks.
