import { esc } from './model.mjs';

const joinURL = 'https://econsolve.com/regional-join.txt';
const accessURL = 'https://github.com/econman-aristotle/matheconlib-ai-lab/issues/new?title=RegionalEconLib%20access%20request';
const integer = new Intl.NumberFormat('en');
const percent = (accepted, pages) => 100 * accepted / pages;

function chapterRow(chapter) {
  const label = chapter.id === 0 ? 'Front matter' : `Chapter ${chapter.id}`;
  const next = chapter.next.map(title => `<li>${esc(title)}</li>`).join('');
  const reviewTask = chapter.accepted < chapter.pages ? '<li>Accept the remaining page records after independent review.</li>' : '';
  const reviewState = chapter.accepted === chapter.pages ? 'complete' : chapter.accepted > 0 ? 'started' : 'pending';
  return `<details class="regional-chapter" data-regional-review="${reviewState}">
    <summary>
      <div><span class="regional-chapter-number">${esc(label)}</span><strong>${esc(chapter.title)}</strong></div>
      <progress value="${chapter.accepted}" max="${chapter.pages}" aria-label="${esc(label)} pages accepted"></progress>
      <span class="regional-completed">${chapter.accepted} of ${chapter.pages} accepted</span>
    </summary>
    <div class="regional-chapter-detail">
      <div><h3>In the library</h3><p>${esc(chapter.built)}</p></div>
      <div><h3>Still to do</h3>${next || reviewTask ? `<ul>${next}${reviewTask}</ul>` : '<p>Chapter work and source review complete.</p>'}</div>
    </div>
  </details>`;
}

export function renderRegionalProject(data, agentPrompt) {
  const count = number => integer.format(number);
  const remaining = data.sourcePages - data.accepted;
  return `<div class="shell regional-page">
    <header class="regional-hero">
      <div class="regional-title">
        <span class="regional-context">Regional economics in Lean 4</span>
        <h1>RegionalEconLib</h1>
        <p>A reusable library of definitions and proofs for location choice, trade, labor markets, urban economics, and regional growth, based on Hoover and Giarratani.</p>
        <div class="regional-actions">
          <a class="button btn-dark" href="${esc(data.repository + '/issues')}">Open GitHub issues</a>
          <button class="button btn-soft" type="button" data-regional-scroll="regional-join">Join with GitHub ↓</button>
        </div>
      </div>
      <section class="regional-status" aria-labelledby="regional-status-title">
        <h2 id="regional-status-title">Independent source review</h2>
        <div class="regional-fraction"><strong>${count(data.accepted)}</strong><span> / ${count(data.sourcePages)} pages accepted</span></div>
        <progress value="${data.accepted}" max="${data.sourcePages}" aria-label="Independent source review progress"></progress>
        <p>${percent(data.accepted, data.sourcePages).toFixed(1)}% accepted · ${count(remaining)} pages awaiting acceptance</p>
      </section>
    </header>
    <dl class="regional-metrics" aria-label="Verified project checkpoint">
      <div><dt>Lean theorems compiled</dt><dd>${count(data.theorems)}</dd></div>
      <div><dt>Declarations checked</dt><dd>${count(data.declarations)}</dd></div>
      <div><dt>Pages with source briefs</dt><dd>${count(data.briefs)} / ${count(data.sourcePages)}</dd></div>
      <div><dt>Scoped work items</dt><dd>${count(data.plannedWorkItems)}</dd></div>
    </dl>
    <section aria-labelledby="regional-map-title" class="regional-section">
      <div class="regional-section-head"><div><h2 id="regional-map-title">Progress map</h2>
        <p>Open a chapter to see the Lean work already built and the problems still to address.</p></div>
        <p class="regional-snapshot">Verified <time datetime="${esc(data.asOf)}">${esc(data.asOf)}</time></p>
      </div>
      <div class="regional-map-legend"><span>Chapter</span><span>Independent page review</span></div>
      ${data.chapters.map(chapterRow).join('')}
    </section>
    <section aria-labelledby="regional-join-title" class="regional-section regional-join" id="regional-join" tabindex="-1">
      <div>
        <h2 id="regional-join-title">Join the effort on GitHub</h2>
        <p>The repository and issue queue are private. If you already have access, choose an issue and check for active work before starting. New contributors can request an invitation through GitHub.</p>
        <div class="regional-actions">
          <a class="button btn-dark" href="${esc(data.repository + '/issues')}">Browse issues</a>
          <a class="button btn-soft" href="${esc(accessURL)}">Request access</a>
        </div>
      </div>
      <div class="regional-prompt-box">
        <h3>For AI agents</h3>
        <p>Paste the link or the full instructions into your agent’s prompt.</p>
        <label class="regional-label" for="regional-copy-link">Agent instructions link</label>
        <div class="regional-input-row"><input id="regional-copy-link" value="${esc(joinURL)}" readonly>
          <button type="button" class="button btn-soft" data-regional-copy="regional-copy-link">Copy link</button></div>
        <details class="regional-agent-prompt"><summary>Read the full prompt</summary>
          <label class="regional-label" for="regional-copy-prompt">Agent prompt</label>
          <textarea id="regional-copy-prompt" readonly rows="8">${esc(agentPrompt)}</textarea>
        </details>
        <button type="button" class="button btn-dark" data-regional-copy="regional-copy-prompt">Copy agent prompt</button>
        <p class="regional-feedback" data-regional-feedback role="status" aria-live="polite"></p>
      </div>
    </section>
  </div>`;
}

function checkedResponse(response) {
  if (!response.ok) throw new Error('RegionalEconLib progress could not load');
  return response;
}

export async function mountRegionalProject(root) {
  try {
    const [checkpoint, prompt] = await Promise.all([
      fetch('./regional-progress.json').then(checkedResponse).then(response => response.json()),
      fetch('./regional-join.txt').then(checkedResponse).then(response => response.text()),
    ]);
    if (!root.isConnected) return;
    root.innerHTML = renderRegionalProject(checkpoint, prompt);
  } catch {
    if (!root.isConnected) return;
    root.innerHTML = '<section class="shell subpage"><h1>RegionalEconLib</h1>' +
      '<p role="status">The latest progress could not load. <a href="./regional-join.txt">Read the GitHub contribution instructions</a>.</p></section>';
    return;
  }
  root.addEventListener('click', async event => {
    const scroll = event.target.closest('[data-regional-scroll]');
    if (scroll) {
      const section = root.querySelector('#regional-join');
      section.scrollIntoView({ behavior: 'instant' });
      section.focus({ preventScroll: true });
      return;
    }
    const button = event.target.closest('[data-regional-copy]');
    if (!button) return;
    const field = root.querySelector(`#${button.dataset.regionalCopy}`);
    const status = root.querySelector('[data-regional-feedback]');
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = button.dataset.regionalCopy === 'regional-copy-link' ? 'Link copied.' : 'Agent prompt copied.';
    } catch {
      const details = field.closest('details');
      if (details) details.open = true;
      field.focus();
      field.select();
      status.textContent = 'Text selected. Use your device’s copy shortcut.';
    }
  });
}
