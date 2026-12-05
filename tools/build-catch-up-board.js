#!/usr/bin/env node
'use strict';
/*
 * Builds the static Catch-Up Mania board from canonical repository data.
 *
 *   node tools/build-catch-up-board.js (--write|--check) [--root PATH]
 *
 * Inputs (no network, no dependencies):
 *   - trophies/trophy-*.html          holder entries, tier, name, game, rarity label/stat
 *   - data/trophy-requirements.json   canonical challenge text
 *   - game-of-the-month.html          game order, cover, month/window label, platform
 *   - users/user-*.html               member identities and display names
 *   - data/catch-up-<year>.json       event ledger naming its page and catch-up awards
 *
 * Only the marked regions of each ledger's page are regenerated:
 *   <!-- catch-up:NAME:start --> ... <!-- catch-up:NAME:end -->
 * for NAME in counts, claims, unclaimed and board. Every input is validated
 * before anything is written; --check never writes and exits 1 on drift.
 */

const fs = require('fs');
const path = require('path');

const SOURCE_ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const mode = args.includes('--write') ? 'write' : args.includes('--check') ? 'check' : null;
const rootArg = args.indexOf('--root');
const ROOT = rootArg >= 0 ? path.resolve(args[rootArg + 1] || '') : SOURCE_ROOT;
const allowed = new Set(['--write', '--check', '--root']);
const unknown = args.filter((arg, i) => !allowed.has(arg) && i !== rootArg + 1);
if (!mode || (args.includes('--write') && args.includes('--check')) || rootArg === args.length - 1 || unknown.length) {
  console.error('Usage: node tools/build-catch-up-board.js (--write|--check) [--root PATH]');
  process.exit(2);
}

const TIERS = ['bronze', 'silver', 'gold', 'bonus'];
const TIER_LABEL = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', bonus: 'Bonus' };
const GROUPS = [
  { key: '2026', heading: '2026', title: '2026 games of the month' },
  { key: '2025', heading: '2025', title: '2025 games of the month' },
  { key: 'bonus', heading: 'Bonus Games', title: 'Bonus games' },
];
const REGIONS = ['counts', 'claims', 'unclaimed', 'board'];

function fail(message) {
  const error = new Error(message);
  error.expected = true;
  throw error;
}
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = rel => fs.existsSync(path.join(ROOT, rel));
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', ndash: '\u2013', mdash: '\u2014', rsquo: '\u2019', lsquo: '\u2018', rdquo: '\u201d', ldquo: '\u201c', middot: '\u00b7', hellip: '\u2026', eacute: '\u00e9', times: '\u00d7' };
function decode(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, ent) => {
    if (ent[0] === '#') return String.fromCodePoint(ent[1].toLowerCase() === 'x' ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10));
    return Object.hasOwn(NAMED, ent.toLowerCase()) ? NAMED[ent.toLowerCase()] : all;
  }).replace(/\s+/g, ' ').trim();
}
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = value => esc(value).replace(/"/g, '&quot;');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function loadMembers() {
  const members = new Map();
  for (const file of fs.readdirSync(path.join(ROOT, 'users')).filter(f => /^user-[a-z0-9_-]+\.html$/i.test(f)).sort()) {
    const slug = file.slice(5, -5);
    const name = (read(path.join('users', file)).match(/<h1 class="profile-hero-name">([^<]+)<\/h1>/) || [])[1];
    members.set(slug, name ? decode(name) : slug);
  }
  if (!members.size) fail('No member profiles found under users/.');
  return members;
}

function loadGames() {
  const archive = read('game-of-the-month.html');
  const headings = [...archive.matchAll(/<h2 class="calendar-year">(?:<span[^>]*>[^<]*<\/span>)?([^<]+)<\/h2>/g)];
  const games = [];
  headings.forEach((heading, index) => {
    const group = GROUPS.find(g => g.heading === decode(heading[1]));
    if (!group) return;
    const section = archive.slice(heading.index, index + 1 < headings.length ? headings[index + 1].index : archive.length);
    const starts = [...section.matchAll(/<div class="month-card[^"]*">/g)].map(m => m.index);
    starts.forEach((start, i) => {
      const card = section.slice(start, i + 1 < starts.length ? starts[i + 1] : section.length);
      const link = card.match(/<a class="month-game" href="games\/([a-z0-9-]+\.html)">([^<]+)<\/a>/);
      if (!link) return; // event cards (e.g. Catch-Up Mania itself) are not games
      const cover = (card.match(/<img src="(images\/covers\/[^"]+)"/) || [])[1];
      const month = (card.match(/<div class="month-name">([^<]+)<\/div>/) || [])[1];
      const platform = (card.match(/<div class="month-platform">([^<]+)<\/div>/) || [])[1];
      if (!cover || !month || !platform) fail(`game-of-the-month.html: incomplete card for games/${link[1]} (cover, month and platform are required)`);
      if (!exists(path.join('games', link[1]))) fail(`game-of-the-month.html: games/${link[1]} does not exist`);
      const thumb = `images/covers/thumbs/${path.basename(cover, path.extname(cover))}-320.jpg`;
      if (!exists(thumb)) fail(`Missing cover thumbnail ${thumb} for games/${link[1]}`);
      const monthText = decode(month);
      games.push({
        page: link[1], title: decode(link[2]), cover, thumb, platform: decode(platform), group: group.key,
        when: group.key === 'bonus' ? `Bonus · ${monthText}` : `${monthText} ${group.heading}`,
      });
    });
  });
  const seen = new Set();
  for (const game of games) {
    if (seen.has(game.page)) fail(`game-of-the-month.html lists games/${game.page} twice`);
    seen.add(game.page);
  }
  if (!games.length) fail('game-of-the-month.html: no game cards found');
  return games;
}

function loadTrophies(catalog) {
  const ids = fs.readdirSync(path.join(ROOT, 'trophies')).filter(f => /^trophy-[a-z0-9-]+\.html$/.test(f)).map(f => f.slice(0, -5)).sort();
  const catalogIds = Object.keys(catalog).sort();
  if (JSON.stringify(ids) !== JSON.stringify(catalogIds)) fail('data/trophy-requirements.json keys must match trophies/*.html exactly');
  const trophies = new Map();
  for (const id of ids) {
    const html = read(path.join('trophies', `${id}.html`));
    const tierText = (html.match(/tcase-nameplate-tier">([^<]+)</) || [])[1] || '';
    const tier = tierText.trim().split(/\s+/)[0].toLowerCase();
    if (!TIERS.includes(tier)) fail(`trophies/${id}.html: unknown tier "${tierText}"`);
    const title = (html.match(/tcase-nameplate-title">([^<]+)</) || [])[1];
    const game = (html.match(/href="\.\.\/games\/([a-z0-9-]+\.html)" class="tcase-nameplate-game"/) || [])[1];
    const label = (html.match(/tcase-rarity-label">([^<]+)</) || [])[1];
    const stat = (html.match(/tcase-rarity-stat">([^<]+)</) || [])[1];
    if (!title || !game || !label || !stat) fail(`trophies/${id}.html: missing name, game link, rarity label or rarity stat`);
    const holders = [...html.matchAll(/<a\b([^>]*)class="tcase-entry"([^>]*)>([\s\S]*?)<\/a>/g)].map(m => {
      const member = (`${m[1]} ${m[2]}`.match(/users\/user-([a-z0-9_-]+)\.html/i) || [])[1];
      const when = (m[3].match(/tcase-entry-(?:date|score)">([^<]*)</) || [])[1];
      if (!member) fail(`trophies/${id}.html: holder entry without a member profile link`);
      return { member, label: when ? decode(when) : '' };
    });
    const statCount = Number((stat.match(/^(\d+) of \d+ members/) || [])[1]);
    if (statCount !== holders.length) fail(`trophies/${id}.html: holder count ${holders.length} disagrees with rarity stat "${decode(stat)}"`);
    trophies.set(id, { id, tier, title: decode(title), game, label: decode(label), stat: decode(stat), holders, requirement: catalog[id] });
  }
  return trophies;
}

function loadLedgers(members, trophies) {
  const dir = path.join(ROOT, 'data');
  const ledgers = fs.readdirSync(dir).filter(f => /^catch-up-\d{4}\.json$/.test(f)).sort().map(file => {
    const rel = path.join('data', file);
    let data;
    try { data = JSON.parse(read(rel)); } catch (error) { fail(`${rel}: invalid JSON (${error.message})`); }
    if (!/^catch-up-mania-\d{4}\.html$/.test(data.page || '') || !exists(data.page)) fail(`${rel}: page must name an existing catch-up-mania-<year>.html file`);
    if (typeof data.creditMonth !== 'string' || !/^[A-Z][a-z]{2} \d{4}$/.test(data.creditMonth)) fail(`${rel}: creditMonth must look like "Dec 2026"`);
    if (!Array.isArray(data.awards)) fail(`${rel}: awards must be an array`);
    for (const key of ['locked', 'records']) {
      for (const id of Object.keys(data[key] || {})) if (!trophies.has(id)) fail(`${rel}: ${key} names unknown trophy ${id}`);
    }
    const seen = new Set();
    data.awards.forEach((award, index) => {
      const where = `${rel} awards[${index}]`;
      if (!members.has(award.member)) fail(`${where}: unknown member "${award.member}"`);
      if (!trophies.has(award.trophy)) fail(`${where}: unknown trophy "${award.trophy}"`);
      const key = `${award.member}|${award.trophy}`;
      if (seen.has(key)) fail(`${where}: duplicate award ${award.member} / ${award.trophy}`);
      seen.add(key);
      const holder = trophies.get(award.trophy).holders.find(h => h.member === award.member && h.label === data.creditMonth);
      if (!holder) fail(`${where}: no matching "${data.creditMonth}" holder entry for ${award.member} on trophies/${award.trophy}.html`);
      if (data.locked && Object.hasOwn(data.locked, award.trophy)) fail(`${where}: ${award.trophy} is locked for this event`);
    });
    for (const trophy of trophies.values()) {
      for (const holder of trophy.holders) {
        if (holder.label === data.creditMonth && !seen.has(`${holder.member}|${trophy.id}`)) {
          fail(`trophies/${trophy.id}.html: ${holder.member} holds a "${data.creditMonth}" entry that is not in the ledger ${rel}`);
        }
      }
    }
    return { rel, ...data };
  });
  if (!ledgers.length) fail('No data/catch-up-<year>.json ledger found');
  return ledgers;
}

function render(ledger, games, trophies, members) {
  const byGame = new Map(games.map(g => [g.page, []]));
  for (const trophy of trophies.values()) {
    if (!byGame.has(trophy.game)) fail(`trophies/${trophy.id}.html links games/${trophy.game}, which is not on the archive page`);
    byGame.get(trophy.game).push(trophy);
  }
  const catalogOrder = [...trophies.keys()];
  for (const [page, list] of byGame) {
    if (!list.length) fail(`games/${page} has no trophy definitions`);
    list.sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier) || catalogOrder.indexOf(a.id) - catalogOrder.indexOf(b.id));
  }
  const locked = ledger.locked || {};
  const records = ledger.records || {};
  const ordered = GROUPS.flatMap(group => games.filter(g => g.group === group.key));
  const monthly = games.filter(g => g.group !== 'bonus').length;
  const out = {};

  out.counts = `\n            <li>All ${trophies.size} trophies from all ${games.length} games are in play: ${monthly} monthly picks and ${games.length - monthly} bonus games.</li>\n            `;

  const awards = ledger.awards;
  if (!awards.length) {
    out.claims = '\n          <p class="cu-empty">Catch-up trophies will appear here as they are recorded.</p>\n          ';
  } else {
    const people = new Set(awards.map(a => a.member)).size;
    const items = awards.map(a => {
      const trophy = trophies.get(a.trophy);
      const game = games.find(g => g.page === trophy.game);
      return `            <li><a href="users/user-${escAttr(a.member)}.html">${esc(members.get(a.member))}</a> — <a href="#cu-${escAttr(trophy.id)}">${esc(trophy.title)}</a> <span class="cu-claim-game">(${esc(game.title)})</span></li>`;
    });
    out.claims = `\n          <p class="cu-tally">${plural(awards.length, 'catch-up trophy', 'catch-up trophies')} recorded · ${plural(people, 'member', 'members')}</p>\n          <ul class="cu-claims-list">\n${items.join('\n')}\n          </ul>\n          `;
  }

  const unclaimed = ordered.flatMap(g => byGame.get(g.page).filter(t => !t.holders.length && !Object.hasOwn(locked, t.id)).map(t => ({ t, g })));
  out.unclaimed = unclaimed.length
    ? `\n          <ul class="cu-unclaimed-list">\n${unclaimed.map(({ t, g }) => `            <li class="cu-unclaimed-item cu-tier-${t.tier}"><span class="cu-tier">${TIER_LABEL[t.tier]}</span> <a href="#cu-${escAttr(t.id)}">${esc(t.title)}</a> <span class="cu-unclaimed-game">${esc(g.title)}</span></li>`).join('\n')}\n          </ul>\n          `
    : '\n          <p class="cu-empty">Every trophy has at least one holder.</p>\n          ';

  const lines = [];
  lines.push('          <form class="cu-filters" id="cu-filters" aria-label="Filter the board" hidden>');
  lines.push('            <div class="cu-filter"><label for="cu-filter-tier">Tier</label> <select id="cu-filter-tier" name="tier"><option value="all">All tiers</option>' + TIERS.map(t => `<option value="${t}">${TIER_LABEL[t]}</option>`).join('') + '</select></div>');
  lines.push('            <div class="cu-filter"><label for="cu-filter-group">Games</label> <select id="cu-filter-group" name="group"><option value="all">All games</option>' + GROUPS.map(g => `<option value="${g.key}">${esc(g.title)}</option>`).join('') + '</select></div>');
  lines.push('            <div class="cu-filter cu-filter-check"><input type="checkbox" id="cu-filter-unclaimed" name="unclaimed" value="1" /> <label for="cu-filter-unclaimed">Unclaimed only</label></div>');
  lines.push('            <button type="reset" class="cu-filter-reset">Show all</button>');
  lines.push('            <p class="cu-filter-status" id="cu-filter-status" aria-live="polite"></p>');
  lines.push('          </form>');
  lines.push('          <div class="cu-board" id="cu-board">');
  for (const group of GROUPS) {
    const list = games.filter(g => g.group === group.key);
    if (!list.length) continue;
    lines.push(`            <section class="cu-group" data-cu-group="${group.key}" aria-labelledby="cu-group-${group.key}">`);
    lines.push(`              <h3 class="cu-group-title" id="cu-group-${group.key}">${esc(group.title)}</h3>`);
    lines.push('              <div class="cu-games">');
    for (const game of list) {
      const slug = game.page.replace(/\.html$/, '');
      lines.push(`                <article class="cu-game" id="cu-game-${escAttr(slug)}" data-cu-group="${group.key}">`);
      lines.push(`                  <a class="cu-game-cover" href="games/${escAttr(game.page)}" tabindex="-1" aria-hidden="true"><img src="${escAttr(game.thumb)}" alt="" width="320" height="320" loading="lazy" decoding="async" /></a>`);
      lines.push('                  <div class="cu-game-info">');
      lines.push(`                    <p class="cu-game-when">${esc(game.when)}</p>`);
      lines.push(`                    <h4 class="cu-game-title"><a href="games/${escAttr(game.page)}">${esc(game.title)}</a></h4>`);
      lines.push(`                    <p class="cu-game-platform">${esc(game.platform)}</p>`);
      lines.push(`                    <a class="cu-game-wtp" href="games/${escAttr(game.page)}#section-where-to-play">Where to play</a>`);
      lines.push('                  </div>');
      lines.push('                  <ul class="cu-trophies">');
      for (const t of byGame.get(game.page)) {
        const holders = t.holders.length ? `${t.stat} · ${t.label}` : 'Unclaimed';
        const flags = Object.hasOwn(locked, t.id) ? ' data-cu-locked="true"' : '';
        lines.push(`                    <li class="cu-trophy cu-tier-${t.tier}" id="cu-${escAttr(t.id)}" data-cu-tier="${t.tier}" data-cu-unclaimed="${t.holders.length ? 'false' : 'true'}"${flags}>`);
        lines.push(`                      <p class="cu-trophy-head"><span class="cu-tier">${TIER_LABEL[t.tier]}</span> <a class="cu-trophy-link" href="trophies/${escAttr(t.id)}.html">${esc(t.title)}</a></p>`);
        lines.push(`                      <p class="cu-challenge">${esc(t.requirement)}</p>`);
        lines.push(`                      <p class="cu-holders">${esc(holders)}</p>`);
        const note = locked[t.id] || records[t.id];
        if (note) lines.push(`                      <p class="cu-trophy-note">${esc(note)}</p>`);
        lines.push('                    </li>');
      }
      lines.push('                  </ul>');
      lines.push('                </article>');
    }
    lines.push('              </div>');
    lines.push('            </section>');
  }
  lines.push('          </div>');
  out.board = `\n${lines.join('\n')}\n          `;
  return out;
}

function applyRegions(source, rel, regions) {
  let html = source;
  for (const name of REGIONS) {
    const start = `<!-- catch-up:${name}:start -->`;
    const end = `<!-- catch-up:${name}:end -->`;
    const a = html.indexOf(start);
    const b = html.indexOf(end);
    if (a < 0 || b < a || html.indexOf(start, a + 1) >= 0 || html.indexOf(end, b + 1) >= 0) fail(`${rel}: needs exactly one ${start} ... ${end} region`);
    html = html.slice(0, a + start.length) + regions[name] + html.slice(b);
  }
  return html;
}

try {
  const catalog = JSON.parse(read(path.join('data', 'trophy-requirements.json')));
  const members = loadMembers();
  const games = loadGames();
  const trophies = loadTrophies(catalog);
  const ledgers = loadLedgers(members, trophies);
  const planned = ledgers.map(ledger => {
    const before = read(ledger.page);
    return { rel: ledger.page, before, after: applyRegions(before, ledger.page, render(ledger, games, trophies, members)) };
  });
  const changed = planned.filter(p => p.before !== p.after);
  if (mode === 'check') {
    if (changed.length) {
      console.error(`Catch-up board is out of date: ${changed.map(p => p.rel).join(', ')}. Run node tools/build-catch-up-board.js --write.`);
      process.exit(1);
    }
    console.log(`Catch-up board synchronized (${planned.map(p => p.rel).join(', ')}).`);
  } else {
    for (const p of changed) fs.writeFileSync(path.join(ROOT, p.rel), p.after);
    console.log(`Catch-up board: ${changed.length} files changed.`);
  }
} catch (error) {
  if (!error.expected) throw error;
  console.error(error.message);
  process.exit(1);
}
