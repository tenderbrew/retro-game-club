#!/usr/bin/env node
/*
 * Regression contract for the generated Catch-Up Mania board.
 *
 * Production API under test:
 *   node tools/build-catch-up-board.js (--write|--check) [--root PATH]
 * Canonical inputs: trophies/*.html holder lists, data/trophy-requirements.json,
 * game-of-the-month.html, users/*.html and each data/catch-up-<year>.json ledger.
 */
'use strict';

const assert = require('assert');
const cp = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BUILD = path.join(ROOT, 'tools', 'build-catch-up-board.js');
const HUB = 'catch-up-mania-2026.html';
const LEDGER = path.join('data', 'catch-up-2026.json');
const fixtureRoots = new Set();
process.on('exit', () => { for (const root of fixtureRoots) fs.rmSync(root, { recursive: true, force: true }); });

function freshFixture() {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'retro-catch-up-fixture-'));
  fixtureRoots.add(fixture);
  const dirs = new Set(['', 'data', 'games', 'trophies', 'users', 'images', path.join('images', 'covers'), path.join('images', 'covers', 'thumbs')]);
  fs.cpSync(ROOT, fixture, {
    recursive: true,
    filter(source) {
      const rel = path.relative(ROOT, source);
      if (!rel) return true;
      if (rel.split(path.sep).includes('.git')) return false;
      if (fs.statSync(source).isDirectory()) return dirs.has(rel);
      const dir = path.dirname(rel) === '.' ? '' : path.dirname(rel);
      if (dir === path.join('images', 'covers', 'thumbs')) return true;
      if (dir.startsWith('images')) return false;
      return rel.endsWith('.html') || rel.endsWith('.json');
    },
  });
  return fixture;
}
function files(root) {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap(e => {
    const full = path.join(root, e.name);
    return e.isDirectory() ? files(full) : [full];
  });
}
function snapshot(root) {
  return Object.fromEntries(files(root).sort().map(f => [path.relative(root, f), fs.readFileSync(f)]));
}
function run(root, mode) {
  return cp.execFileSync(process.execPath, [BUILD, mode, '--root', root], { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' });
}
function expectFailure(label, root, mode, pattern) {
  const before = snapshot(root);
  assert.throws(() => run(root, mode), error => {
    assert.notStrictEqual(error.status, 0, `${label}: unexpectedly passed`);
    assert.match(`${error.stdout || ''}\n${error.stderr || ''}`, pattern, `${label}: wrong failure reason`);
    return true;
  }, label);
  const after = snapshot(root);
  assert.deepStrictEqual(Object.keys(after), Object.keys(before), `${label}: file set changed`);
  for (const [file, content] of Object.entries(before)) assert.ok(after[file].equals(content), `${label}: wrote ${file}`);
}
const read = (root, rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const write = (root, rel, text) => fs.writeFileSync(path.join(root, rel), text);
function replaceOnce(root, rel, from, to) {
  const source = read(root, rel);
  const changed = source.replace(from, to);
  assert.notStrictEqual(changed, source, `mutation did not match ${rel}`);
  write(root, rel, changed);
}
function region(html, name) {
  const m = html.match(new RegExp(`<!-- catch-up:${name}:start -->([\\s\\S]*?)<!-- catch-up:${name}:end -->`));
  assert.ok(m, `missing ${name} region`);
  return m[1];
}
// Record a December catch-up award for an unclaimed gold trophy, exactly as a batch would.
function awardTomeGold(root, { ledger = true, holder = true } = {}) {
  const rel = path.join('trophies', 'trophy-eternal-darkness-gold.html');
  if (holder) {
    replaceOnce(root, rel, /<div class="tcase-entry tcase-entry-empty">[\s\S]*?<\/div>\s*<\/div>/,
      '<a href="../users/user-zou.html" class="tcase-entry">\n                <span class="tcase-entry-rank">01</span>\n                <img src="../images/users/zou.png" alt="Zou\'s avatar" class="tcase-entry-avatar" />\n                <div class="tcase-entry-info"><span class="tcase-entry-name">Zou</span></div>\n                <span class="tcase-entry-date">Dec 2026</span>\n              </a>');
    replaceOnce(root, rel, 'tcase-rarity tcase-rarity-unclaimed', 'tcase-rarity tcase-rarity-legendary');
    replaceOnce(root, rel, /<span class="tcase-rarity-label">Unclaimed<\/span>/, '<span class="tcase-rarity-label">Legendary</span>');
    // Unclaimed pages print "0 of 28 members" with no percentage; claimed pages add one.
    replaceOnce(root, rel, /<span class="tcase-rarity-stat">0 of 28 members<\/span>/, '<span class="tcase-rarity-stat">1 of 28 members (4%)</span>');
  }
  if (ledger) {
    const data = JSON.parse(read(root, LEDGER));
    data.awards.push({ member: 'zou', trophy: 'trophy-eternal-darkness-gold', batch: 1 });
    write(root, LEDGER, `${JSON.stringify(data, null, 2)}\n`);
  }
}

const failures = [];
function check(label, fn) {
  try { fn(); console.log(`ok - ${label}`); }
  catch (error) { failures.push(`${label}: ${error.message}`); console.error(`not ok - ${label}\n  ${error.message}`); }
}

check('generator exists and the committed board is synchronized', () => {
  assert.ok(fs.existsSync(BUILD), 'missing tools/build-catch-up-board.js');
  assert.match(cp.execFileSync(process.execPath, [BUILD, '--check'], { cwd: ROOT, encoding: 'utf8' }), /synchronized/i);
});

check('static board is complete without JavaScript: 28 games, 66 trophies, every catalog requirement', () => {
  const html = read(ROOT, HUB);
  const board = region(html, 'board');
  assert.strictEqual((board.match(/<article class="cu-game"/g) || []).length, 28);
  assert.strictEqual((board.match(/<li class="cu-trophy /g) || []).length, 66);
  const ids = [...board.matchAll(/class="cu-trophy-link" href="trophies\/(trophy-[a-z0-9-]+)\.html"/g)].map(m => m[1]);
  const catalog = JSON.parse(read(ROOT, path.join('data', 'trophy-requirements.json')));
  assert.deepStrictEqual([...new Set(ids)].sort(), Object.keys(catalog).sort());
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  for (const [id, req] of Object.entries(catalog)) assert.ok(board.includes(`<p class="cu-challenge">${esc(req)}</p>`), `missing requirement for ${id}`);
  assert.ok(!/<script/i.test(board), 'board must be static HTML');
  assert.match(region(html, 'counts'), /All 66 trophies from all 28 games are in play: 23 monthly picks and 5 bonus games\./);
  assert.ok(/<form class="cu-filters" id="cu-filters"[^>]*hidden/.test(board), 'filters stay hidden until JavaScript enables them');
});

check('hub trophy-page links appear only on the board, once per trophy', () => {
  const html = read(ROOT, HUB);
  const all = [...html.matchAll(/href="trophies\/(trophy-[a-z0-9-]+)\.html"/g)];
  assert.strictEqual(all.length, 66);
  for (const name of ['unclaimed', 'claims']) assert.ok(!/href="trophies\//.test(region(html, name)), `${name} must link to board anchors, not trophy pages`);
});

check('unclaimed spotlight lists exactly the zero-holder trophies', () => {
  const html = read(ROOT, HUB);
  const zero = fs.readdirSync(path.join(ROOT, 'trophies')).filter(f => f.endsWith('.html'))
    .filter(f => !/<a\b[^>]*class="tcase-entry"/.test(read(ROOT, path.join('trophies', f)))).map(f => f.slice(0, -5)).sort();
  const listed = [...region(html, 'unclaimed').matchAll(/href="#cu-(trophy-[a-z0-9-]+)"/g)].map(m => m[1]).sort();
  assert.deepStrictEqual(listed, zero);
});

check('a recorded catch-up award makes --check fail until --write regenerates, then is idempotent', () => {
  const fixture = freshFixture();
  awardTomeGold(fixture);
  expectFailure('stale board', fixture, '--check', /out of date/i);
  assert.match(run(fixture, '--write'), /1 files? changed/i);
  const first = read(fixture, HUB);
  assert.match(run(fixture, '--write'), /0 files changed/i);
  assert.strictEqual(read(fixture, HUB), first, 'second --write changed bytes');
  assert.match(run(fixture, '--check'), /synchronized/i);
  assert.ok(!region(first, 'unclaimed').includes('#cu-trophy-eternal-darkness-gold'), 'claimed trophy still listed as unclaimed');
  assert.match(region(first, 'board'), /id="cu-trophy-eternal-darkness-gold"[\s\S]*?1 of 28 members \(4%\)/);
  const claims = region(first, 'claims');
  assert.match(claims, /1 catch-up trophy recorded · 1 member/);
  assert.match(claims, /href="users\/user-zou\.html">Zou<\/a>/);
  assert.match(claims, /href="#cu-trophy-eternal-darkness-gold"/);
});

check('ledger and trophy holders must agree in both directions', () => {
  const noHolder = freshFixture();
  awardTomeGold(noHolder, { holder: false });
  expectFailure('ledger award without a December holder entry', noHolder, '--check', /no matching .*Dec 2026.* holder/i);
  const noLedger = freshFixture();
  awardTomeGold(noLedger, { ledger: false });
  expectFailure('December holder missing from the ledger', noLedger, '--write', /not in the ledger/i);
});

check('ledger rejects unknown members, unknown trophies and duplicates without writing', () => {
  for (const [label, award, pattern] of [
    ['unknown member', { member: 'not-a-member', trophy: 'trophy-eternal-darkness-gold', batch: 1 }, /unknown member/i],
    ['unknown trophy', { member: 'zou', trophy: 'trophy-not-a-definition', batch: 1 }, /unknown trophy/i],
  ]) {
    const fixture = freshFixture();
    const data = JSON.parse(read(fixture, LEDGER));
    data.awards.push(award);
    write(fixture, LEDGER, `${JSON.stringify(data, null, 2)}\n`);
    expectFailure(label, fixture, '--write', pattern);
  }
  const dup = freshFixture();
  awardTomeGold(dup);
  const data = JSON.parse(read(dup, LEDGER));
  data.awards.push({ member: 'zou', trophy: 'trophy-eternal-darkness-gold', batch: 2 });
  write(dup, LEDGER, `${JSON.stringify(data, null, 2)}\n`);
  expectFailure('duplicate award', dup, '--write', /duplicate/i);
});

check('holder count must agree with the trophy page rarity stat', () => {
  const fixture = freshFixture();
  replaceOnce(fixture, path.join('trophies', 'trophy-eternal-darkness-silver.html'), /<span class="tcase-rarity-stat">1 of 28 members \(4%\)<\/span>/,
    '<span class="tcase-rarity-stat">2 of 28 members (7%)</span>');
  expectFailure('stat disagreement', fixture, '--check', /disagrees/i);
});

check('missing cover thumbnail fails loudly', () => {
  const fixture = freshFixture();
  fs.rmSync(path.join(fixture, 'images', 'covers', 'thumbs', 'tomba-320.jpg'));
  expectFailure('missing thumbnail', fixture, '--check', /thumbnail/i);
});

check('text from canonical sources is HTML-escaped', () => {
  const fixture = freshFixture();
  const rel = path.join('data', 'trophy-requirements.json');
  const catalog = JSON.parse(read(fixture, rel));
  catalog['trophy-tomba-gold'] = 'Collect <every> golden item & smile.';
  write(fixture, rel, `${JSON.stringify(catalog, null, 2)}\n`);
  run(fixture, '--write');
  const html = read(fixture, HUB);
  assert.ok(html.includes('Collect &lt;every&gt; golden item &amp; smile.'));
  assert.ok(!html.includes('<every>'));
});

check('fixtures are unique and live under the configured temp directory', () => {
  const a = freshFixture();
  const b = freshFixture();
  assert.notStrictEqual(a, b);
  for (const f of [a, b]) assert.ok(f.startsWith(`${os.tmpdir()}${path.sep}`));
});

if (failures.length) {
  console.error(`\nFAIL (${failures.length} regression groups)\n${failures.map(x => `- ${x}`).join('\n')}`);
  process.exit(1);
}
console.log('\nPASS - Catch-Up Mania board is generated, complete and guarded');
