import { test as base, expect } from '@playwright/test';

// Real public identifiers, invented display data. No claims, awards, people or private briefs.
const target = (id, title) => ({
  id, title, field: 'Fixture economics', category: 'Fixture economics', kind: 'known',
  difficulty: 25, utility: 50, summary: 'Synthetic public catalogue entry.',
  statement: 'Example statement for the invitation test.', assumptions: ['Fixture only.'],
  leanModule: 'Fixture', leanName: 'example', leanStatement: 'True', upstreamSource: null,
});
export const parent = target('MEL-008', 'Fixture household budget');
const step = (id, title) => ({ ...target(id, title), parentId: parent.id, reductionId: 'RED-001' });
export const child = step('MEL-801', 'Fixture lower bound');
const reductions = [{
  id: 'RED-001', parentId: parent.id, title: 'Fixture bounds', summary: 'Two synthetic steps.',
  children: [child, step('MEL-802', 'Fixture upper bound')],
}];
const ledgerURL = 'https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/lab-ledger/data/ledger.json';
const ledger = { version: 1, claims: [], awards: [], revocations: [] };

export const test = base.extend({
  isolatedNetwork: [async ({ context, baseURL }, use) => {
    const origin = new URL(baseURL).origin;
    const unexpected = [];
    await context.route('**/*', async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (req.method() === 'GET') {
        if (url.origin + url.pathname === ledgerURL) return route.fulfill({ json: ledger });
        if (url.origin === origin) {
          if (url.pathname === '/problems.json') return route.fulfill({ json: [parent] });
          if (url.pathname === '/reductions.json') return route.fulfill({ json: reductions });
          if (['document', 'script', 'stylesheet', 'image', 'font'].includes(req.resourceType())) {
            return route.continue(); // Real static assets from the local build, no API traffic.
          }
        }
      }
      unexpected.push(`${req.method()} ${url.origin}${url.pathname}`);
      await route.abort('blockedbyclient');
    });
    await use();
    expect(unexpected, 'No external navigation, API writes or live data requests').toEqual([]);
  }, { auto: true }],
});

// Capture writes in this page only. Never read or change the operating system clipboard.
export async function installClipboard(page, deny) {
  await page.addInitScript(denied => {
    const clipboard = window.testClipboard = { attempts: [], text: null };
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      async writeText(text) {
        clipboard.attempts.push(text);
        if (denied) throw new DOMException('Denied by the test browser', 'NotAllowedError');
        clipboard.text = text;
      },
    } });
    // A browser may also refuse the legacy copy path. Exercise the visible manual fallback.
    const original = document.execCommand.bind(document);
    document.execCommand = (command, ...args) => command.toLowerCase() === 'copy' ? false : original(command, ...args);
  }, deny);
}
