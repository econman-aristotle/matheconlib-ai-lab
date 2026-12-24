import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { renderRegionalProject, mountRegionalProject } from '../web/regional-project.mjs';

const progress = JSON.parse(await readFile(new URL('../web/regional-progress.json', import.meta.url), 'utf8'));
const prompt = await readFile(new URL('../web/regional-join.txt', import.meta.url), 'utf8');

test('chapter totals match the documented coverage and review checkpoint', () => {
  assert.equal(progress.chapters.length, 14);
  assert.equal(progress.chapters.reduce((sum, chapter) => sum + chapter.pages, 0), progress.sourcePages);
  assert.equal(progress.chapters.reduce((sum, chapter) => sum + chapter.accepted, 0), progress.accepted);
  assert.ok(progress.chapters.every(chapter => chapter.accepted >= 0 && chapter.accepted <= chapter.pages));
  assert.notEqual(progress.briefs, progress.accepted);
});

test('overview renders the project heading, chapter map, and both copy controls', () => {
  const html = renderRegionalProject(progress, prompt);
  assert.match(html, /<h1>RegionalEconLib<\/h1>/);
  assert.match(html, /24\.7% accepted/);
  assert.match(html, /https:\/\/github\.com\/econman-aristotle\/RegionalEconLib\/issues/);
  assert.match(html, /data-regional-copy="regional-copy-prompt"/);
  assert.match(html, /https:\/\/econsolve\.com\/regional-join\.txt/);
  assert.equal((html.match(/<details class="regional-chapter"/g) ?? []).length, progress.chapters.length);
  assert.doesNotMatch(renderRegionalProject(progress, '<script>bad()</script>'), /<script>/);
});

test('failure state keeps the copied instructions reachable', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = () => Promise.resolve({ ok: false });
    const root = { isConnected: true, innerHTML: '' };
    await mountRegionalProject(root);
    assert.match(root.innerHTML, /regional-join\.txt/);
  } finally {
    globalThis.fetch = original;
  }
});
