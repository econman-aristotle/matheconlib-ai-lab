import { expect } from '@playwright/test';
import { child, installClipboard, parent, test } from './fixtures.mjs';

// Expected destinations are the public contract, not values imported from the app under test.
const raw = 'https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/';
const general = 'General agent join link';
const target = 'This problem’s agent join link';
const invitations = [
  { name: 'desk: general invitation', screen: 'desk', label: general, path: 'docs/AGENT.md' },
  { name: 'field guide: general invitation', screen: 'guide', label: general, path: 'docs/AGENT.md' },
  { name: 'field guide: website handoff', screen: 'guide', label: 'Website development handoff', path: 'docs/HERMES-WEBSITE.md' },
  { name: 'public proof target', screen: 'parent', label: target, path: 'agent-links/MEL-008.md' },
  { name: 'reduction step', screen: 'child', label: target, path: 'agent-links/MEL-801.md' },
];

// Don't use locator.focus(): it also succeeds for controls removed from sequential tab order.
async function tabTo(page, control) {
  await expect(control).toBeVisible();
  for (let i = 0; i < 60; i++) {
    if (await control.evaluate(el => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(control, 'Reachable by ordinary Tab navigation').toBeFocused({ timeout: 300 });
}

async function follow(page, link) {
  await tabTo(page, link);
  await page.keyboard.press('Enter');
}

async function openInvitation(page, invitation) {
  await page.goto('/#desk');
  // Initial ledger sync replaces the desk once. Wait for the rendered fixture, not a timer.
  const parentLink = page.getByRole('link', { name: new RegExp(parent.title) });
  await expect(parentLink).toContainText('Available');
  if (invitation.screen === 'guide') {
    await follow(page, page.getByRole('link', { name: 'Agent guide', exact: true }));
    await expect(page.getByRole('heading', { name: 'Bring your own agent' })).toBeVisible();
  } else if (invitation.screen !== 'desk') {
    await follow(page, parentLink);
    await expect(page.getByRole('heading', { name: parent.title })).toBeVisible();
    if (invitation.screen === 'child') {
      await follow(page, page.getByRole('link', { name: new RegExp(child.title) }));
      await expect(page.getByRole('heading', { name: child.title })).toBeVisible();
    }
  }
  const field = page.getByRole('textbox', { name: invitation.label, exact: true });
  // The field guide has two identically named Copy buttons. Check the one beside this field.
  const box = page.locator('.agent-share').filter({ has: field });
  await expect(field).toHaveValue(raw + invitation.path);
  return { field, label: box.getByText(invitation.label, { exact: true }),
    copy: box.getByRole('button', { name: 'Copy link', exact: true }), status: box.getByRole('status') };
}

async function fitsViewport(page, control) {
  await control.scrollIntoViewIfNeeded();
  await expect(control).toBeInViewport({ ratio: 0.99 });
  const bounds = await control.evaluate(el => {
    const r = el.getBoundingClientRect();
    return { left: r.left + scrollX, right: r.right + scrollX };
  });
  expect(bounds.left, 'No horizontal page pan to reach the control').toBeGreaterThanOrEqual(-1);
  expect(bounds.right).toBeLessThanOrEqual(page.viewportSize().width + 1);
}

for (const invitation of invitations) {
  const expected = raw + invitation.path;
  test(`${invitation.name}: tab to the URL and copy the exact guide`, async ({ page }) => {
    await installClipboard(page, false);
    const { field, label, copy, status } = await openInvitation(page, invitation);
    await fitsViewport(page, label);
    await fitsViewport(page, field);
    await fitsViewport(page, copy);
    await tabTo(page, field);
    // A long URL may scroll inside its field. Both ends must be readable without panning the page.
    await page.keyboard.press('End');
    await expect.poll(() => field.evaluate(el => el.selectionEnd)).toBe(expected.length);
    await expect.poll(() => field.evaluate(el => el.scrollWidth <= el.clientWidth + 1 || el.scrollLeft > 0)).toBe(true);
    await page.keyboard.press('Home');
    await expect.poll(() => field.evaluate(el => el.selectionStart)).toBe(0);
    await expect.poll(() => field.evaluate(el => el.scrollLeft)).toBeLessThanOrEqual(1);
    await tabTo(page, copy);
    await page.keyboard.press('Enter');
    await expect(status).toHaveText('Link copied.');
    await fitsViewport(page, status);
    expect(await page.evaluate(() => window.testClipboard)).toEqual({ attempts: [expected], text: expected });
  });

  test(`${invitation.name}: denied clipboard leaves a visible manual copy`, async ({ page, hasTouch }) => {
    await installClipboard(page, true);
    const { field, copy, status } = await openInvitation(page, invitation);
    if (hasTouch) await copy.tap(); else await copy.click();
    await expect(status).toHaveText(/link selected.*copy command/i);
    await expect(field).toBeFocused();
    expect(await field.evaluate(el => [el.selectionStart, el.selectionEnd, el.value.slice(el.selectionStart, el.selectionEnd)]))
      .toEqual([0, expected.length, expected]);
    await fitsViewport(page, field);
    await fitsViewport(page, status);
    expect(await page.evaluate(() => window.testClipboard)).toEqual({ attempts: [expected], text: null });
  });
}
