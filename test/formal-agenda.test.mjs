import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {buildAgenda} from '../scripts/formal-agenda.mjs'

async function json(path) {
  return JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8'))
}

const [inventory, coordination, catalogue, reductions] = await Promise.all([
  json('web/formal-inventory.json'), json('web/formal-coordination.json'),
  json('catalog/problems.json'), json('catalog/reductions.json'),
])
const targets = [...catalogue, ...reductions.flatMap(r => r.children)]
const agenda = buildAgenda(inventory, coordination, targets)
const byId = new Map(agenda.map(t => [t.id, t]))

test('each brief has a stable ID, public sources, concrete acceptance checks and an acyclic dependency graph', () => {
  assert.equal(byId.size, agenda.length)
  for (const t of agenda) {
    assert.match(t.id, /^[a-z][a-z0-9-]*$/)
    for (const key of ['title', 'statement', 'origin', 'kind', 'area']) assert.ok(t[key], t.id + ' ' + key)
    assert.ok(t.acceptance.length && t.acceptance.every(s => s.length > 30), t.id)
    assert.ok(t.sources.length && t.sources.every(s => s.label && new URL(s.url).protocol === 'https:'), t.id)
    assert.equal(new Set(t.sources.map(s => s.url)).size, t.sources.length, t.id)
    assert.ok(t.modules.every(name => inventory.modules.some(m => m.name === name)), t.id)
  }
  const seen = new Set()
  function visit(id, path) {
    assert.ok(byId.has(id), id)
    assert.ok(!path.has(id), 'Dependency cycle at ' + id)
    if (seen.has(id)) return
    for (const p of byId.get(id).dependsOn) visit(p, new Set([...path, id]))
    seen.add(id)
  }
  for (const id of byId.keys()) visit(id, new Set())
})

test('curated validation projects cover every research module with its immutable source link', () => {
  const assignments = agenda.filter(t => t.kind === 'Module validation')
  const covered = new Set(assignments.flatMap(t => t.modules))
  const expected = inventory.modules.filter(m => ['library', 'example'].includes(m.role))
  assert.deepEqual(covered, new Set(expected.map(m => m.name)))
  for (const m of expected) {
    assert.ok(assignments.some(t => t.modules.includes(m.name) && t.sources.some(s => s.url === m.url)), m.name)
  }
  const sourceFiles = new Set(inventory.files.map(f => f.path))
  const pinned = '/blob/' + inventory.source.sha + '/'
  for (const s of agenda.flatMap(t => t.sources)) {
    if (s.url.includes(pinned)) assert.ok(sourceFiles.has(s.url.split(pinned)[1].split('#')[0]), s.url)
  }
})

test('the ten lab targets preserve their economic statements, independent origins and reduction route', () => {
  const proofs = agenda.filter(t => t.proofTarget)
  assert.deepEqual(proofs.map(t => t.proofTarget).sort(), targets.map(t => t.id).sort())
  for (const target of targets) {
    const [t] = proofs.filter(t => t.proofTarget === target.id)
    assert.equal(t.statement, target.statement)
    assert.equal(t.title, target.title)
    assert.equal(t.modules.length > 0, Boolean(target.upstreamSource))
    if (target.upstreamSource) assert.ok(t.sources.some(s => s.url === target.upstreamSource))
  }
  assert.deepEqual(byId.get('proof-mel-008').dependsOn, ['proof-mel-801', 'proof-mel-802'])
  assert.deepEqual(byId.get('proof-mel-801').dependsOn, [])
})

test('upstream roadmaps, unranked frontiers, downstream proposals and research packages have distinct provenance', () => {
  const priorities = agenda.filter(t => t.kind === 'Roadmap priority')
  assert.deepEqual(priorities.map(t => t.priority).sort(), [1, 1, 1, 2, 2, 3, 3, 3, 3, 3])
  assert.ok(priorities.every(t => t.sources.some(s => s.url.endsWith('/issues/234'))))
  assert.equal(byId.get('roadmap-scores').milestones.length, 62)
  assert.equal(byId.get('issue-447').milestones.length, 50)
  assert.ok(byId.get('roadmap-finance').milestones.some(m => m.number === 'F1a' && m.sourceChecked))
  for (const t of agenda.filter(t => t.kind === 'Research frontier')) {
    assert.match(t.origin, /^EconSolve research question/)
    assert.ok(t.sources.some(s => s.url.includes('website/src/index.njk')))
    assert.equal(t.proofTarget, undefined)
  }
})

test('issue verification uses current PR state, respects drafts and excludes closed issues', () => {
  const n = 400
  const issue = coordination.issues.find(i => i.number === n)
  const open = {number: 9001, state: 'OPEN', closes: [n], title: 'A changed theorem', url: 'https://github.com/matheconlib/matheconlib/pull/9001', draft: true}
  const unrelated = {...open, number: 9002, closes: [], title: 'For #4000 only'}
  const closed = {...open, number: 419, state: 'CLOSED', draft: false}
  const change = {...coordination, pulls: [open, unrelated, closed]}
  const active = buildAgenda(inventory, change, []).find(t => t.id === 'issue-400')
  assert.equal(active.upstreamState, 'OPEN')
  assert.deepEqual(active.relatedPulls, [9001])
  assert.ok(active.sources.some(s => s.label.includes('Draft PR #9001')))
  assert.equal(active.proofTarget, undefined)
  const completed = {...change, issues: [{...issue, state: 'CLOSED'}]}
  assert.ok(!buildAgenda(inventory, completed, []).some(t => t.id === 'issue-400'))
})

test('the closed project history and administrative work stay in the coordination index', () => {
  const issues = new Map(coordination.issues.map(i => [i.number, i]))
  for (const task of agenda.filter(t => t.kind === 'Upstream coordination')) {
    assert.equal(issues.get(task.upstreamIssue)?.state, 'OPEN')
    assert.ok(task.sources.some(s => s.url === issues.get(task.upstreamIssue).url))
  }
  assert.ok(!byId.has('issue-178'))
  assert.ok(!byId.has('issue-38'))
  assert.ok(byId.get('roadmap-matching').sources.some(s => s.label.includes('#38 · closed')))
})
