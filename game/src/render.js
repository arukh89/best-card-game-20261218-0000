// Emberledger renderer: every screen as DOM so card text stays crisp at
// thumbnail size. Cards are large, glossy, colour+shape coded by suit.
import { CARD_BY_ID, RELIC_BY_ID, SUITS } from './cards.js';
import { ZONES, intentIcon, intentLabel } from './enemies.js';
import { resolveCard, upcomingIntents } from './engine.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NODE_ICON = { battle: '⚔', elite: '♜', boss: '♚', shop: '◉', rest: '☾', event: '?' };
const NODE_NAME = { battle: 'Battle', elite: 'Elite', boss: 'BOSS', shop: 'Market', rest: 'Rest', event: 'Event' };

export function cardHtml(inst, opts = {}) {
  const card = typeof inst === 'string' ? CARD_BY_ID[inst] : resolveCard(inst);
  const suit = SUITS[card.suit];
  const uid = typeof inst === 'string' ? '' : inst.uid;
  const playable = opts.playable ? ' playable' : '';
  const dim = opts.dim ? ' dim' : '';
  const key = opts.key ? `<span class="card-key">${opts.key}</span>` : '';
  return `<button type="button" class="card suit-${card.suit} rarity-${card.rarity}${playable}${dim}"
    ${uid ? `data-action="play" data-uid="${uid}"` : ''} ${opts.action ? `data-action="${opts.action}" data-index="${opts.index ?? ''}"` : ''}
    style="--suit:${suit.color};--deep:${suit.deep}" aria-label="${esc(card.name)}, cost ${card.cost}. ${esc(card.text)}">
    <span class="card-cost">${card.cost}</span>${key}
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-art"><span class="card-glyph">${suit.shape}</span><span class="card-art-name">${suit.name}</span></span>
    <span class="card-type">${suit.shape} ${suit.name} · ${card.rarity}${card.upgraded ? ' · upgraded' : ''}</span>
    <span class="card-text">${esc(card.text)}</span>
  </button>`;
}
function miniCardHtml(inst) {
  const card = resolveCard(inst); const suit = SUITS[card.suit];
  return `<span class="mini-card suit-${card.suit}" style="--suit:${suit.color};--deep:${suit.deep}" title="${esc(card.name)}">
    <b>${card.cost}</b><i>${suit.shape}</i><em>${esc(card.name)}</em></span>`;
}
function hpBar(hp, max, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / Math.max(1, max)) * 100));
  return `<div class="hpbar ${cls}"><span style="width:${pct}%"></span><b>${Math.max(0, hp)} / ${max} HP</b></div>`;
}
function statusChips(pairs) {
  const chips = pairs.filter(([, v]) => v > 0).map(([label, v, cls]) => `<span class="chip ${cls || ''}">${label} ${v}</span>`).join('');
  return chips ? `<div class="chips">${chips}</div>` : '';
}
export function mapStripHtml(run) {
  return `<div class="map-strip" aria-label="Run map">${run.map.map((row, step) => {
    const node = row.find((n) => n.done) || row[0];
    const state = step <= run.step ? 'done' : step === run.step + 1 ? 'next' : '';
    return `<span class="map-node ${state} type-${node.type}" title="Step ${step + 1}: ${row.map((n) => NODE_NAME[n.type]).join(' or ')}">${NODE_ICON[node.type]}<small>${step + 1}</small></span>${step < 8 ? '<span class="map-link"></span>' : ''}`;
  }).join('')}</div>`;
}
function topBarHtml(run, ui) {
  const zone = ZONES[Math.min(2, Math.floor(Math.max(0, run.step) / 3))];
  return `<header class="topbar">
    <div class="brand"><span class="brand-mark">▲●◆</span><div><strong>EMBERLEDGER</strong><small>${zone.name} · step ${Math.max(0, run.step) + 1}/9 · seed ${esc(run.seedText)}</small></div></div>
    ${mapStripHtml(run)}
    <div class="top-stats">
      <span class="stat gold">◉ ${run.gold}</span>
      <span class="stat">♥ ${Math.max(0, run.hp)}/${run.maxHp}</span>
      <span class="stat">▤ Deck ${run.deck.length}</span>
      <span class="relics">${run.relics.map((id) => `<span class="relic" title="${esc(RELIC_BY_ID[id].name)}: ${esc(RELIC_BY_ID[id].text)}">${RELIC_BY_ID[id].icon}</span>`).join('') || '<span class="relic none">no relic</span>'}</span>
      <button type="button" class="icon-btn" data-action="help" aria-label="How to play">?</button>
      <button type="button" class="icon-btn" data-action="sound" aria-label="Toggle sound">${ui.muted ? '✕' : '♪'}</button>
    </div></header>`;
}
function logHtml(run) {
  return `<aside class="log-panel"><h3>Ledger</h3>${run.log.slice(-6).map((line) => `<p>${esc(line)}</p>`).join('')}</aside>`;
}
function suitCounts(run) {
  const counts = { ember: 0, tide: 0, thorn: 0 };
  for (const inst of run.deck) counts[CARD_BY_ID[inst.id].suit] += 1;
  return counts;
}

export function titleHtml(ui) {
  const hero = ['meteor-ledger', 'tidal-crown', 'queen-of-thorns'];
  return `<section class="screen title-screen">
    <div class="title-left">
      <p class="eyebrow">A COMPLETE DECKBUILDER CARD GAME · 36 CARDS · 9-STEP RUN</p>
      <h1>EMBER<span>LEDGER</span></h1>
      <p class="tagline">Duel the vault keepers with Ember, Tide and Thorn. Read the enemy's face-up intent cards, chain all three suits for the <b>Trinity Combo</b>, draft relics and upgrades — and take the Thorn Crown.</p>
      <div class="suit-row">${Object.values(SUITS).map((s) => `<span class="suit-badge" style="--suit:${s.color}"><b>${s.shape}</b> ${s.name}<small>${s.role}</small></span>`).join('')}</div>
      <div class="title-controls">
        <div class="diff-row" role="group" aria-label="Difficulty">${['story', 'normal', 'hard'].map((d) => `<button type="button" class="diff ${ui.difficulty === d ? 'on' : ''}" data-action="difficulty" data-index="${d}">${d}</button>`).join('')}</div>
        <label class="seed-label">Seed <input id="seed-input" value="${esc(ui.seed)}" maxlength="24" aria-label="Run seed"></label>
        <button type="button" class="primary big" data-action="start">▶ Start the run</button>
        <button type="button" class="ghost" data-action="help">How to play</button>
      </div>
      <div class="title-facts"><span>⚔ 9 foes, face-up intents</span><span>♛ 8 relics</span><span>◉ market · rest · events</span><span>⌨ keys 1–8, E end turn</span></div>
    </div>
    <div class="title-right"><div class="hero-fan">${hero.map((id, i) => `<div class="hero-card h${i}">${cardHtml(id)}</div>`).join('')}</div>
      <div class="title-map"><h3>The road to the Crown</h3><div class="zone-row">${ZONES.map((z, i) => `<span class="zone z${i}"><b>${z.name}</b><small>${z.sub}</small></span>`).join('<span class="zone-arrow">→</span>')}</div>
      <p>Battle → Elite → Market → Rest → <b class="boss-word">♚ The Thorn Crown</b>. Every run is seeded; the same seed deals the same road.</p></div>
    </div></section>`;
}

export function mapHtml(run, ui) {
  const row = run.map[run.step + 1] || [];
  const counts = suitCounts(run);
  return `${topBarHtml(run, ui)}<section class="screen map-screen">
    <h2>Choose your next step <small>${ZONES[Math.min(2, Math.floor((run.step + 1) / 3))].name}</small></h2>
    <div class="choice-row">${row.map((node, i) => `<button type="button" class="node-card type-${node.type}" data-action="node" data-index="${i}">
      <span class="node-icon">${NODE_ICON[node.type]}</span><strong>${NODE_NAME[node.type]}</strong>
      <small>${{ battle: 'Win gold and draft a card', elite: 'Hard fight — win a relic', boss: 'The Thorn Crown awaits', shop: 'Buy cards, relics, healing', rest: 'Heal 30% or upgrade a card', event: 'A strange bargain' }[node.type]}</small>
      <span class="node-step">Step ${node.step + 1} of 9</span></button>`).join('')}</div>
    <div class="map-bottom">
      <div class="deck-panel"><h3>Your deck — ${run.deck.length} cards <small>▲ Ember ${counts.ember} · ● Tide ${counts.tide} · ◆ Thorn ${counts.thorn}</small></h3>
      <div class="mini-deck">${run.deck.map(miniCardHtml).join('')}</div></div>
      ${logHtml(run)}
    </div></section>`;
}

function intentCardHtml(intent, strength, active) {
  return `<div class="intent-card ${active ? 'active' : ''} kind-${intent.kind}">
    <span class="intent-icon">${intentIcon(intent)}</span>
    <strong>${esc(intentLabel(intent, strength))}</strong>
    <small>${active ? 'NEXT — counter it!' : 'then…'}</small></div>`;
}

export function battleHtml(run, ui) {
  const b = run.battle;
  const intents = upcomingIntents(run, 3);
  const combo = ['ember', 'tide', 'thorn'].map((suit) => `<span class="combo-dot ${b.suitsThisTurn.includes(suit) ? 'on' : ''}" style="--suit:${SUITS[suit].color}">${SUITS[suit].shape}</span>`).join('');
  return `${topBarHtml(run, ui)}<section class="screen battle-screen">
    <div class="battle-main">
      <aside class="fighter player-panel">
        <div class="fighter-head"><span class="portrait player">♟</span><div><h2>You — Ledger Knight</h2><small>Turn ${b.turn} · ${run.difficulty}</small></div></div>
        ${hpBar(run.hp, run.maxHp, 'player')}
        <div class="energy-row"><span class="energy-label">Energy</span>${Array.from({ length: Math.max(b.maxEnergy, b.energy) }, (_, i) => `<span class="orb ${i < b.energy ? 'on' : ''}">◆</span>`).join('')}<b>${b.energy}/${b.maxEnergy}</b></div>
        <div class="block-line">⛨ Block <b>${b.playerBlock}</b></div>
        ${statusChips([['Strength', b.playerStrength, 'good'], ['Burn', b.playerBurn, 'bad'], ['Weak', b.playerWeak, 'bad'], ['Vulnerable', b.playerVuln, 'bad']])}
        <div class="combo-box"><h3>Trinity Combo ${b.comboDone ? '— DONE ✓' : ''}</h3><div class="combo-dots">${combo}</div><small>Play ▲+●+◆ in one turn: +1 energy, draw 1, 4 damage</small></div>
        <div class="piles"><span>▤ Draw <b>${b.drawPile.length}</b></span><span>♻ Discard <b>${b.discard.length}</b></span><span>✕ Exhaust <b>${b.exhausted.length}</b></span></div>
      </aside>
      <div class="arena">
        <div class="enemy-zone">
          <div class="intent-hand"><span class="intent-label">Opponent's hand — intents face-up</span><div class="intent-row">${intents.map((intent, i) => intentCardHtml(intent, b.enemyStrength, i === 0)).join('')}</div></div>
          <div class="enemy-hero" style="--hue:${b.hue}">
            <span class="enemy-glyph">${b.glyph}</span>
            <div class="enemy-info"><h2>${esc(b.foeName)} ${b.boss ? '<span class="boss-tag">BOSS</span>' : b.elite ? '<span class="elite-tag">ELITE</span>' : ''}</h2><small>${esc(b.foeTitle)}</small>
            ${hpBar(b.enemyHp, b.enemyMaxHp, 'enemy')}
            <div class="block-line">⛨ Block <b>${b.enemyBlock}</b></div>
            ${statusChips([['Burn', b.enemyBurn, 'bad'], ['Poison', b.enemyPoison, 'good'], ['Weak', b.enemyWeak, 'good'], ['Vulnerable', b.enemyVuln, 'good'], ['Strength', b.enemyStrength, 'bad']])}
            </div></div>
        </div>
        <div class="table-line"><span class="vs">VS</span><span class="table-hint">${ui.message || 'Click a card (or press 1–8). Counter the NEXT intent.'}</span></div>
      </div>
      ${logHtml(run)}
    </div>
    <div class="hand-zone">
      <div class="hand">${b.hand.map((inst, i) => cardHtml(inst, { playable: resolveCard(inst).cost <= b.energy, dim: resolveCard(inst).cost > b.energy, key: i + 1 })).join('') || '<p class="empty-hand">Hand empty — end your turn.</p>'}</div>
      <button type="button" class="primary end-turn" data-action="end-turn">End turn ▸<small>enemy acts as shown</small></button>
    </div></section>`;
}

export function rewardHtml(run, ui) {
  const r = run.reward;
  return `${topBarHtml(run, ui)}<section class="screen center-screen">
    <h2 class="win-word">Victory! <small>+${r.gold} gold${r.elite ? ' · elite relic claimed' : ''}</small></h2>
    <p class="screen-sub">Draft one card into your deck (${run.deck.length} cards), or skip to keep it lean.</p>
    <div class="choice-cards">${r.choices.map((id, i) => cardHtml(id, { action: 'reward', index: i })).join('')}</div>
    <button type="button" class="ghost" data-action="reward" data-index="-1">Skip — take only the gold</button>
    ${logHtml(run)}</section>`;
}

export function shopHtml(run, ui) {
  const s = run.shop;
  return `${topBarHtml(run, ui)}<section class="screen center-screen">
    <h2>◉ The Vault Market <small>you have ${run.gold} gold</small></h2>
    <div class="choice-cards">${s.cards.map((item, i) => `<div class="shop-item">${cardHtml(item.id, { action: 'buy-card', index: i, dim: run.gold < item.price })}<span class="price ${run.gold < item.price ? 'cant' : ''}">◉ ${item.price}</span></div>`).join('') || '<p>Sold out of cards.</p>'}</div>
    <div class="shop-services">
      ${s.relic ? `<button type="button" class="service" data-action="buy-relic" ${run.gold < s.relic.price ? 'disabled' : ''}>${RELIC_BY_ID[s.relic.id].icon} ${esc(RELIC_BY_ID[s.relic.id].name)}<small>${esc(RELIC_BY_ID[s.relic.id].text)} · ◉ ${s.relic.price}</small></button>` : ''}
      <button type="button" class="service" data-action="shop-heal" ${run.gold < s.healPrice || run.hp >= run.maxHp ? 'disabled' : ''}>♥ Field tonic<small>Heal 18 HP · ◉ ${s.healPrice}</small></button>
    </div>
    <details class="remove-box"><summary>Remove a card from your deck — ◉ ${s.removePrice} (click a card)</summary>
      <div class="mini-deck clickable">${run.deck.map((inst) => `<button type="button" class="mini-btn" data-action="shop-remove" data-uid="${inst.uid}">${miniCardHtml(inst)}</button>`).join('')}</div></details>
    <button type="button" class="primary" data-action="leave-shop">Leave the market ▸</button>
  </section>`;
}

export function restHtml(run, ui) {
  return `${topBarHtml(run, ui)}<section class="screen center-screen">
    <h2>☾ A quiet landing <small>HP ${run.hp}/${run.maxHp}</small></h2>
    <div class="choice-row">
      <button type="button" class="node-card type-rest" data-action="rest-heal"><span class="node-icon">♥</span><strong>Rest</strong><small>Heal ${Math.round(run.maxHp * 0.3)} HP (30%)</small></button>
      <div class="node-card type-event static"><span class="node-icon">⬆</span><strong>Upgrade</strong><small>Pick a card below to upgrade it (+)</small></div>
    </div>
    <div class="mini-deck clickable wide">${run.deck.map((inst) => `<button type="button" class="mini-btn" data-action="rest-upgrade" data-uid="${inst.uid}" ${inst.upgraded ? 'disabled' : ''}>${miniCardHtml(inst)}</button>`).join('')}</div>
  </section>`;
}

export function eventHtml(run, ui) {
  const e = run.event;
  return `${topBarHtml(run, ui)}<section class="screen center-screen">
    <h2>? ${esc(e.title)}</h2><p class="screen-sub big-sub">${esc(e.text)}</p>
    <div class="choice-row">${e.choices.map((choice, i) => `<button type="button" class="node-card type-event" data-action="event" data-index="${i}"><span class="node-icon">${['Ⅰ', 'Ⅱ', 'Ⅲ'][i]}</span><strong>${esc(choice.label)}</strong></button>`).join('')}</div>
    ${logHtml(run)}</section>`;
}

export function endHtml(run) {
  const won = run.won; const s = run.stats;
  const counts = suitCounts(run);
  return `<section class="screen end-screen ${won ? 'victory' : 'defeat'}">
    <p class="eyebrow">${won ? 'THE THORN CROWN FALLS' : 'THE LEDGER CLOSES'}</p>
    <h1 class="end-title">${won ? '♛ VICTORY' : '✕ DEFEAT'}</h1>
    <p class="tagline">${won ? 'You took the vault crown with Ember, Tide and Thorn in one hand.' : `Your run ended at step ${run.step + 1} of 9. The next seed deals a new road.`}</p>
    <div class="score-line">Final score <b>${run.score.toLocaleString('en-US')}</b> · seed ${esc(run.seedText)} · ${run.difficulty}</div>
    <div class="stats-grid">
      <span><b>${s.battles}</b><small>battles</small></span><span><b>${s.elites}</b><small>elites</small></span>
      <span><b>${s.cardsPlayed}</b><small>cards played</small></span><span><b>${s.combos}</b><small>Trinity combos</small></span>
      <span><b>${s.damageDealt}</b><small>damage dealt</small></span><span><b>${s.damageTaken}</b><small>damage taken</small></span>
      <span><b>${run.deck.length}</b><small>deck cards</small></span><span><b>${run.relics.length}</b><small>relics</small></span>
      <span><b>${run.gold}</b><small>gold left</small></span><span><b>${Math.max(0, run.hp)}/${run.maxHp}</b><small>final HP</small></span>
    </div>
    <div class="end-bottom">
      <div class="deck-panel"><h3>Final deck — ▲ ${counts.ember} · ● ${counts.tide} · ◆ ${counts.thorn}</h3>
        <div class="mini-deck">${run.deck.map(miniCardHtml).join('')}</div>
        <div class="relic-line">${run.relics.map((id) => `<span class="relic-chip">${RELIC_BY_ID[id].icon} ${esc(RELIC_BY_ID[id].name)}</span>`).join('') || 'No relics this run.'}</div></div>
      <div class="end-actions">${mapStripHtml(run)}
        <button type="button" class="primary big" data-action="again">↻ New run, same seed</button>
        <button type="button" class="ghost" data-action="title">Title screen</button></div>
    </div></section>`;
}

export function helpHtml() {
  return `<div class="overlay" role="dialog" aria-label="How to play"><div class="help-card">
    <h2>How to play Emberledger</h2>
    <ol>
      <li><b>Read the opponent's hand.</b> The enemy's next three intent cards are face-up; the NEXT one resolves exactly as shown when you end your turn. Block it, weaken it, or kill first.</li>
      <li><b>Chain the Trinity.</b> Play one ▲ Ember, one ● Tide and one ◆ Thorn card in a single turn for +1 Energy, draw 1 and 4 damage.</li>
      <li><b>Draft and thin.</b> After each battle pick 1 of 3 cards (or skip). Markets sell cards and relics and remove weak cards; rests heal or upgrade.</li>
      <li><b>Statuses:</b> Burn and Poison tick each enemy turn; Weak deals 25% less; Vulnerable takes 50% more; Block absorbs damage and resets each turn.</li>
      <li><b>Win</b> by beating the Thorn Crown at step 9. Lose at 0 HP. Same seed = same road, same foes.</li>
      <li><b>Keys:</b> 1–8 play a card, E or Space ends the turn, H toggles this help.</li>
    </ol>
    <button type="button" class="primary" data-action="help">Close</button></div></div>`;
}
