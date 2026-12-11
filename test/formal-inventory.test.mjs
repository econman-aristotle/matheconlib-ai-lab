import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const inventory = JSON.parse(readFileSync(new URL('../web/formal-inventory.json',import.meta.url),'utf8'));
const generator = fileURLToPath(new URL('../scripts/inventory-mathecon.py',import.meta.url));
const upstream = fileURLToPath(new URL('../../official/',import.meta.url));
const python = process.platform === 'win32' ? 'python' : 'python3';
const {source, files, modules, counts} = inventory;

test('file, module and declaration indexes agree and link to an immutable source', () => {
  assert.equal(inventory.version,1);
  assert.match(source.sha,/^[0-9a-f]{40}$/);
  assert.ok(Number.isFinite(Date.parse(source.committedAt)));
  assert.equal(files.length,counts.files);
  assert.equal(new Set(files.map(f=>f.path)).size,files.length);
  assert.equal(new Set(modules.map(m=>m.name)).size,modules.length);
  assert.deepEqual(modules.map(m=>m.path),files.filter(f=>f.type==='lean').map(f=>f.path));
  assert.equal(modules.length,counts.modules);
  assert.equal(modules.flatMap(m=>m.declarations).length,counts.declarations);
  assert.equal(modules.flatMap(m=>m.gaps).length,counts.gaps);
  const fileMap=new Map(files.map(f=>[f.path,f]));
  for(const file of files) {
    assert.ok(file.url.startsWith('https://github.com/'+source.repo+'/blob/'+source.sha+'/'));
    assert.match(file.oid,/^[0-9a-f]{40}$/);
    assert.ok(file.type && file.role);
  }
  for(const module of modules){
    assert.equal(module.url,fileMap.get(module.path).url);
    assert.equal(module.role,fileMap.get(module.path).role);
    assert.ok(inventory.areas.includes(module.area));
    assert.ok(module.imports.every(i => typeof i==='string' && i.length));
    assert.ok(module.declarations.every(d=>d.name && d.kind && Number.isInteger(d.line) && d.line>0));
    assert.ok(module.gaps.every(g=>g.kind && g.line>0));
  }
});

test('pinned census distinguishes production, an intentionally admitted fixture, and CI evidence', () => {
  if(source.sha!=='c38cf7b41f22dac9a71272b2671ffc1fe923d284') return;
  assert.equal(counts.files,527);
  assert.equal(counts.modules,420);
  assert.equal(counts.productionModules,229);
  assert.equal(counts.productionDeclarations,3194);
  assert.equal(inventory.signatureComparison.modules,counts.productionModules);
  assert.equal(inventory.signatureComparison.renderedDeclarations,2902);
  assert.equal(inventory.signatureComparison.matchingExplicitNames,2818);
  assert.equal(inventory.signatureComparison.url,source.signatureIndexUrl);
  assert.equal(counts.projectGaps,0);
  assert.equal(counts.gaps,1);
  const demo=modules.find(m=>m.name==='DocsFixture.Signatures');
  assert.equal(demo.role,'fixture');
  assert.equal(demo.auditScope,'outside-project-audit');
  assert.equal(demo.gaps[0].line,32);
  assert.equal(demo.gaps[0].kind,'sorry');
  const upstream=modules.find(m=>m.name==='MathEconLib.SingleParameter.Basic');
  assert.ok(upstream.declarations.some(d=>d.name==='MathEconLib.SingleParameterProblem.payoff'));
  assert.equal(upstream.role,'library');
  assert.equal(modules.find(m=>m.name==='MathEconLib').role,'index');
  assert.equal(files.find(f=>f.path==='scripts/tests/fixtures/docs-e2e/lean-toolchain').type,'symlink');
  assert.equal(inventory.buildEvidence.sha,source.sha);
  assert.deepEqual(inventory.buildEvidence.steps.map(s=>s.conclusion),['success','success']);
});

test('four declarations match independently checked name, kind and upstream line', ()=>{
  if(source.sha !== 'c38cf7b41f22dac9a71272b2671ffc1fe923d284') return;
  const references = [
    ['MathEconLib/Choice/Basic.lean','MathEconLib.Choice.ChoiceFunction.rejected',82],
    ['MathEconLib/Competition/Cournot/Linear.lean','MathEconLib.Competition.Cournot.symmetricQuantity',50],
    ['MathEconLib/DynamicProgramming/Bellman.lean','MathEconLib.DynamicProgramming.FiniteDecisionProblem.objective',64],
    ['MathEconLib/SingleParameter/Basic.lean','MathEconLib.SingleParameterProblem.payoff',79]
  ];
  for (const [path,name,line] of references) {
    assert.deepEqual(modules.find(m=>m.path===path).declarations.find(d=>d.name===name), {name,kind:'def',line});
  }
});

test('lexer preserves proof expressions and rejects comments, literals and quoted tactics', () => {
  const sample = [
    'module','public import Mathlib.Order.Basic','namespace Econ',
    '/- theorem wrong := by sorry /- admit -/ -/',
    'def quoted := r##"by sorry and \\"admit\\""##',
    'def doc := "by sorry"', 'def tacticSample := '+String.fromCharCode(96)+'(tactic| exact (by sorry))',
    '-- theorem bogus : True := by admit','@[simp] theorem valid : True := trivial',
    'section Example','private theorem hole : True := by sorry','end Example',
    'def «admit» := 1','def stringTerm : String := s! /- gap in prose -/ "{(by admit : Nat)}"',
    'example : True := by admit','end Econ'
  ].join('\n');
  const inspect = 'import json,runpy,sys; source=runpy.run_path(sys.argv[1]); print(json.dumps(source["source_records"](sys.stdin.read())))';
  const run=spawnSync(python,['-B','-c',inspect,generator],{input:sample,encoding:'utf8'});
  assert.equal(run.status,0,run.stderr || String(run.error));
  const [imports, declarations, holes]=JSON.parse(run.stdout);
  assert.deepEqual(imports,['Mathlib.Order.Basic']);
  assert.deepEqual(holes.map(h=>[h.kind,h.line]),[['sorry',11],['admit',14],['admit',15]]);
  assert.ok(declarations.some(d=>d.name==='Econ.hole' && d.line===11));
  assert.ok(declarations.some(d=>d.name==='Econ.valid'&&d.kind==='theorem'));
  assert.ok(declarations.some(d=>d.anonymous && d.kind==='example'));
  assert.ok(!declarations.some(d=>/wrong|bogus/.test(d.name)));
});

test('census matches git ls-files in a matching upstream checkout', t => {
  if(!existsSync(upstream+'.git')) return t.skip('Provide ../official to compare the external tree.');
  const head=spawnSync('git',['-C',upstream,'rev-parse','HEAD'],{encoding:'utf8'});
  if(head.stdout.trim()!==source.sha) return t.skip('The available checkout is at another revision.');
  const tracked=spawnSync('git',['-C',upstream,'ls-files','-z'],{encoding:'utf8'});
  assert.equal(tracked.status,0,tracked.stderr);
  const names=tracked.stdout.split('\0').filter(Boolean).sort();
  assert.deepEqual(files.map(f=>f.path).sort(),names);
});
