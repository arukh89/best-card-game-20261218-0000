// Emberledger run engine: pure, seeded, DOM-free. The browser UI and the
// headless balance bot both drive this same state machine, so a bot run is a
// real playthrough of the shipped rules.
import { CARD_BY_ID, REWARD_POOL, RELICS, STARTER_DECK, upgradedCard } from './cards.js';
import { ENEMIES, ENEMY_BY_ID } from './enemies.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function hashSeed(text) {
  let h = 2166136261;
  for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const DIFFICULTY = {
  story: { hp: 72, enemyScale: 0.85, gold: 110, label: 'Story' },
  normal: { hp: 62, enemyScale: 0.96, gold: 90, label: 'Normal' },
  hard: { hp: 54, enemyScale: 1.15, gold: 80, label: 'Hard' },
};
export const DIFFICULTIES = Object.keys(DIFFICULTY);

let uidCounter = 1;
export function cardInstance(id, upgraded = false) {
  return { uid: uidCounter++, id, upgraded };
}
export function resolveCard(inst) {
  const base = CARD_BY_ID[inst.id];
  return inst.upgraded ? upgradedCard(base) : base;
}

function shuffled(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

// A 9-step branching run: three zones, a shop and a rest guaranteed, boss last.
export function buildMap(rng) {
  const steps = [];
  const plan = [
    ['battle', 'battle'], ['battle', 'event'], ['elite', 'shop'],
    ['battle', 'rest'], ['battle', 'event'], ['elite', 'shop'],
    ['battle', 'battle'], ['rest', 'shop'], ['boss'],
  ];
  plan.forEach((types, step) => {
    steps.push(types.map((type, lane) => ({ step, lane, type, zone: Math.floor(step / 3), done: false })));
  });
  // Seeded flavour: swap the two lanes sometimes so seeds feel different.
  for (const row of steps) if (row.length > 1 && rng() < 0.5) row.reverse();
  return steps;
}

export function createRun(seedText = 'emberledger', difficulty = 'normal') {
  const seed = hashSeed(seedText);
  const rng = makeRng(seed);
  const diff = DIFFICULTY[difficulty] || DIFFICULTY.normal;
  const run = {
    seedText: String(seedText), seed, difficulty, rngState: null,
    screen: 'map', step: -1, map: buildMap(rng),
    hp: diff.hp, maxHp: diff.hp, gold: diff.gold,
    deck: STARTER_DECK.map((id) => cardInstance(id)),
    relics: [], battle: null, reward: null, shop: null, event: null,
    log: ['The vault ledger opens. Choose your first step.'],
    stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, damageTaken: 0, combos: 0, goldEarned: 0, turns: 0 },
    score: 0, over: false, won: false,
  };
  run._rng = rng;
  return run;
}
function rngOf(run) { return run._rng; }
function log(run, line) { run.log.push(line); if (run.log.length > 40) run.log.shift(); }
export function hasRelic(run, id) { return run.relics.includes(id); }
function gainGold(run, amount) {
  const total = hasRelic(run, 'vault-key') ? Math.round(amount * 1.25) : amount;
  run.gold += total; run.stats.goldEarned += total; return total;
}

function enemyForNode(run, node) {
  const rng = rngOf(run);
  if (node.type === 'boss') return ENEMY_BY_ID['thorn-crown'];
  const pool = ENEMIES.filter((e) => e.zone === node.zone && (node.type === 'elite' ? e.elite : !e.elite && !e.boss));
  return pick(rng, pool.length ? pool : ENEMIES.filter((e) => !e.boss));
}

export function enterNode(run, lane) {
  const row = run.map[run.step + 1];
  if (!row || run.over) return run;
  const node = row[Math.min(lane, row.length - 1)];
  run.step += 1; node.done = true; run.currentNode = node;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startBattle(run, node);
  else if (node.type === 'shop') openShop(run);
  else if (node.type === 'rest') { run.screen = 'rest'; log(run, 'A quiet landing. Heal, or upgrade a card.'); }
  else openEvent(run);
  return run;
}

export function startBattle(run, node) {
  const rng = rngOf(run);
  const foe = enemyForNode(run, node);
  const scale = (DIFFICULTY[run.difficulty] || DIFFICULTY.normal).enemyScale;
  const hp = Math.round(foe.hp * scale * (0.95 + rng() * 0.1));
  run.battle = {
    foeId: foe.id, foeName: foe.name, foeTitle: foe.title, hue: foe.hue, glyph: foe.glyph,
    elite: !!foe.elite, boss: !!foe.boss,
    enemyHp: hp, enemyMaxHp: hp, enemyBlock: 0, enemyStrength: 0,
    enemyBurn: 0, enemyPoison: 0, enemyWeak: 0, enemyVuln: 0,
    playerBlock: hasRelic(run, 'tide-charm') ? 8 : 0,
    playerStrength: 0, playerBurn: 0, playerWeak: 0, playerVuln: 0,
    energy: 3 + (hasRelic(run, 'storm-battery') ? 1 : 0), maxEnergy: 3,
    turn: 1, intentIndex: 0, suitsThisTurn: [], comboDone: false,
    drawPile: shuffled(rng, run.deck), hand: [], discard: [], exhausted: [],
    lastEvents: [],
  };
  drawCards(run, 5 + (hasRelic(run, 'brass-compass') ? 1 : 0));
  run.screen = 'battle';
  run.stats.battles += 1; if (foe.elite) run.stats.elites += 1;
  log(run, `${foe.name}, ${foe.title} — ${hp} HP. Its intent cards are face-up.`);
  return run;
}

export function currentIntent(run) {
  const b = run.battle; if (!b) return null;
  const foe = ENEMY_BY_ID[b.foeId];
  return foe.intents[b.intentIndex % foe.intents.length];
}
export function upcomingIntents(run, count = 3) {
  const b = run.battle; if (!b) return [];
  const foe = ENEMY_BY_ID[b.foeId];
  return Array.from({ length: count }, (_, i) => foe.intents[(b.intentIndex + i) % foe.intents.length]);
}

export function drawCards(run, n) {
  const b = run.battle; const rng = rngOf(run);
  for (let i = 0; i < n; i++) {
    if (b.hand.length >= 8) return;
    if (!b.drawPile.length) {
      if (!b.discard.length) return;
      b.drawPile = shuffled(rng, b.discard); b.discard = [];
    }
    b.hand.push(b.drawPile.pop());
  }
}

function dealToEnemy(run, amount) {
  const b = run.battle;
  let dmg = amount;
  if (b.enemyVuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(b.enemyBlock, dmg);
  b.enemyBlock -= blocked; dmg -= blocked;
  b.enemyHp -= dmg; run.stats.damageDealt += dmg;
  b.lastEvents.push({ kind: 'enemy-damage', amount: dmg, blocked });
  return dmg;
}
function dealToPlayer(run, amount) {
  const b = run.battle;
  let dmg = amount;
  if (b.playerVuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(b.playerBlock, dmg);
  b.playerBlock -= blocked; dmg -= blocked;
  run.hp -= dmg; run.stats.damageTaken += dmg;
  b.lastEvents.push({ kind: 'player-damage', amount: dmg, blocked });
  if (dmg > 0 && hasRelic(run, 'thorn-ring') && b.enemyHp > 0) dealToEnemy(run, 3);
  return dmg;
}

export function canPlay(run, inst) {
  return run.screen === 'battle' && run.battle && !run.over && resolveCard(inst).cost <= run.battle.energy;
}

export function playCard(run, uid) {
  const b = run.battle;
  if (!b || run.over) return false;
  const index = b.hand.findIndex((c) => c.uid === uid);
  if (index < 0) return false;
  const inst = b.hand[index]; const card = resolveCard(inst);
  if (card.cost > b.energy) return false;
  b.lastEvents = [{ kind: 'play', name: card.name, suit: card.suit }];
  b.energy -= card.cost;
  b.hand.splice(index, 1);
  run.stats.cardsPlayed += 1;
  if (!b.suitsThisTurn.includes(card.suit)) b.suitsThisTurn.push(card.suit);
  const hits = card.hits || 1;
  const perHit = Math.floor((card.dmg + b.playerStrength) * (b.playerWeak > 0 ? 0.75 : 1));
  if (card.dmg) for (let i = 0; i < hits && b.enemyHp > 0; i++) dealToEnemy(run, perHit);
  if (card.block) b.playerBlock += card.block;
  if (card.burn) b.enemyBurn += card.burn + (hasRelic(run, 'ember-pendant') ? 1 : 0);
  if (card.poison) b.enemyPoison += card.poison;
  if (card.weak) b.enemyWeak += card.weak;
  if (card.vuln) b.enemyVuln += card.vuln;
  if (card.strength) b.playerStrength += card.strength;
  if (card.heal) run.hp = Math.min(run.maxHp, run.hp + card.heal);
  if (card.gold) gainGold(run, card.gold);
  if (card.energy) b.energy += card.energy;
  if (card.draw) drawCards(run, card.draw);
  (card.exhaust ? b.exhausted : b.discard).push(inst);
  log(run, `Played ${card.name}.`);
  // Trinity Combo: one card of each suit in a single turn.
  if (b.suitsThisTurn.length >= 3 && !b.comboDone) {
    b.comboDone = true; run.stats.combos += 1;
    b.energy += 1; drawCards(run, 1); dealToEnemy(run, 4);
    b.lastEvents.push({ kind: 'combo' });
    log(run, 'TRINITY COMBO! +1 Energy, draw 1, 4 damage.');
  }
  if (b.enemyHp <= 0) winBattle(run);
  return true;
}

export function endTurn(run) {
  const b = run.battle;
  if (!b || run.over) return run;
  b.lastEvents = [];
  // Burn and poison tick on the enemy before it acts.
  if (b.enemyBurn > 0) { dealToEnemy(run, b.enemyBurn); b.enemyBurn = Math.max(0, b.enemyBurn - 1); log(run, 'Burn ticks.'); }
  if (b.enemyHp > 0 && b.enemyPoison > 0) { dealToEnemy(run, b.enemyPoison); b.enemyPoison = Math.max(0, b.enemyPoison - 1); log(run, 'Poison ticks.'); }
  if (b.enemyHp <= 0) { winBattle(run); return run; }
  // The face-up intent resolves exactly as shown.
  const intent = currentIntent(run);
  const weakFactor = b.enemyWeak > 0 ? 0.75 : 1;
  if (intent.kind === 'attack') {
    const per = Math.floor((intent.dmg + b.enemyStrength) * weakFactor);
    for (let i = 0; i < (intent.hits || 1) && run.hp > 0; i++) dealToPlayer(run, per);
    log(run, `${b.foeName} attacks for ${per}${intent.hits > 1 ? ` ×${intent.hits}` : ''}.`);
  } else if (intent.kind === 'guard') { b.enemyBlock += intent.block; log(run, `${b.foeName} guards ${intent.block}.`); }
  else if (intent.kind === 'buff') { b.enemyStrength += intent.strength; log(run, `${b.foeName} gains ${intent.strength} Strength.`); }
  else if (intent.kind === 'burn') { b.playerBurn += intent.burn; log(run, `You catch ${intent.burn} Burn.`); }
  else { if (intent.weak) b.playerWeak += intent.weak; if (intent.vuln) b.playerVuln += intent.vuln; log(run, `${b.foeName} hexes you.`); }
  b.intentIndex += 1;
  if (run.hp <= 0) { loseRun(run); return run; }
  // New player turn: statuses decay, block resets, fresh hand.
  if (b.playerBurn > 0) { run.hp -= b.playerBurn; run.stats.damageTaken += b.playerBurn; b.playerBurn = Math.max(0, b.playerBurn - 1); if (run.hp <= 0) { loseRun(run); return run; } }
  b.enemyWeak = Math.max(0, b.enemyWeak - 1); b.enemyVuln = Math.max(0, b.enemyVuln - 1);
  b.playerWeak = Math.max(0, b.playerWeak - 1); b.playerVuln = Math.max(0, b.playerVuln - 1);
  b.discard.push(...b.hand); b.hand = [];
  b.playerBlock = 0; b.energy = b.maxEnergy; b.turn += 1; run.stats.turns += 1;
  b.suitsThisTurn = []; b.comboDone = false;
  drawCards(run, 5);
  return run;
}

function winBattle(run) {
  const b = run.battle; const rng = rngOf(run);
  const gold = gainGold(run, b.boss ? 120 : b.elite ? 55 + Math.floor(rng() * 25) : 24 + Math.floor(rng() * 18));
  if (hasRelic(run, 'ledger-seal')) run.hp = Math.min(run.maxHp, run.hp + 4);
  log(run, `${b.foeName} falls. +${gold} gold.`);
  run.score += b.boss ? 1000 : b.elite ? 300 : 150;
  if (b.boss) { run.over = true; run.won = true; run.screen = 'victory'; finishScore(run); return; }
  const choices = shuffled(rng, REWARD_POOL).slice(0, 3);
  const relicChoices = (b.elite) ? shuffled(rng, RELICS.filter((r) => !run.relics.includes(r.id))).slice(0, 1) : [];
  run.reward = { gold, choices, relicChoices, elite: b.elite };
  run.screen = 'reward';
}
export function takeReward(run, choiceIndex) {
  if (run.screen !== 'reward' || !run.reward) return run;
  if (choiceIndex >= 0 && run.reward.choices[choiceIndex]) {
    const id = run.reward.choices[choiceIndex];
    run.deck.push(cardInstance(id));
    log(run, `Added ${CARD_BY_ID[id].name} to your deck (${run.deck.length} cards).`);
  } else log(run, 'Skipped the card reward.');
  for (const relic of run.reward.relicChoices) gainRelic(run, relic.id);
  run.reward = null; run.battle = null; run.screen = 'map';
  return run;
}
export function gainRelic(run, id) {
  if (run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'crown-shard') { run.maxHp += 10; run.hp = Math.min(run.maxHp, run.hp + 10); }
  log(run, `Relic gained: ${RELICS.find((r) => r.id === id)?.name || id}.`);
}

function openShop(run) {
  const rng = rngOf(run);
  const cards = shuffled(rng, REWARD_POOL).slice(0, 4).map((id) => ({
    id, price: CARD_BY_ID[id].rarity === 'rare' ? 110 : CARD_BY_ID[id].rarity === 'uncommon' ? 70 : 45,
  }));
  const relicPool = RELICS.filter((r) => !run.relics.includes(r.id));
  run.shop = { cards, relic: relicPool.length ? { id: pick(rng, relicPool).id, price: 130 } : null, removePrice: 60, healPrice: 45 };
  run.screen = 'shop';
  log(run, 'The vault market. Spend gold, thin the deck, or heal.');
}
export function shopBuyCard(run, index) {
  const item = run.shop?.cards[index];
  if (!item || run.gold < item.price) return false;
  run.gold -= item.price; run.deck.push(cardInstance(item.id)); run.shop.cards.splice(index, 1);
  log(run, `Bought ${CARD_BY_ID[item.id].name}.`); return true;
}
export function shopBuyRelic(run) {
  if (!run.shop?.relic || run.gold < run.shop.relic.price) return false;
  run.gold -= run.shop.relic.price; gainRelic(run, run.shop.relic.id); run.shop.relic = null; return true;
}
export function shopRemove(run, uid) {
  if (!run.shop || run.gold < run.shop.removePrice || run.deck.length <= 8) return false;
  const i = run.deck.findIndex((c) => c.uid === uid);
  if (i < 0) return false;
  run.gold -= run.shop.removePrice;
  log(run, `Removed ${CARD_BY_ID[run.deck[i].id].name} from your deck.`);
  run.deck.splice(i, 1); return true;
}
export function shopHeal(run) {
  if (!run.shop || run.gold < run.shop.healPrice || run.hp >= run.maxHp) return false;
  run.gold -= run.shop.healPrice; run.hp = Math.min(run.maxHp, run.hp + 18); return true;
}
export function leaveShop(run) { run.shop = null; run.screen = 'map'; return run; }

export function restHeal(run) {
  run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
  log(run, `Rested. HP ${run.hp}/${run.maxHp}.`); run.screen = 'map'; return run;
}
export function restUpgrade(run, uid) {
  const inst = run.deck.find((c) => c.uid === uid && !c.upgraded);
  if (!inst) return false;
  inst.upgraded = true;
  log(run, `Upgraded ${CARD_BY_ID[inst.id].name} to ${CARD_BY_ID[inst.id].name}+.`);
  run.screen = 'map'; return true;
}

const EVENTS = [
  { id: 'fountain', title: 'The Ember Fountain', text: 'Molten gold bubbles in a stone ledger. Drink deep, or bottle it?',
    choices: [
      { label: 'Drink — heal 14', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 14); return 'Warmth spreads. +14 HP.'; } },
      { label: 'Bottle it — gain 55 gold', apply: (run) => `Bottled and sold. +${gainGold(run, 55)} gold.` },
      { label: 'Offer a card — remove 1, gain a relic', apply: (run, rng) => {
        if (run.deck.length > 8) run.deck.splice(Math.floor(rng() * run.deck.length), 1);
        const pool = RELICS.filter((r) => !run.relics.includes(r.id));
        if (pool.length) gainRelic(run, pick(rng, pool).id);
        return 'The fountain accepts your offering.';
      } },
    ] },
  { id: 'archivist', title: 'The Drowned Archivist', text: 'A keeper of sunken decks offers one page of power — for a price in blood.',
    choices: [
      { label: 'Pay 8 HP — gain a rare card', apply: (run, rng) => {
        run.hp -= 8;
        const rares = REWARD_POOL.filter((id) => CARD_BY_ID[id].rarity === 'rare');
        const id = pick(rng, rares); run.deck.push(cardInstance(id));
        return `You gain ${CARD_BY_ID[id].name}.`;
      } },
      { label: 'Study — upgrade a random card', apply: (run, rng) => {
        const pool = run.deck.filter((c) => !c.upgraded);
        if (pool.length) pick(rng, pool).upgraded = true;
        return 'A page rewrites itself in your deck.';
      } },
      { label: 'Walk away — gain 30 gold', apply: (run) => `You keep your blood. +${gainGold(run, 30)} gold.` },
    ] },
  { id: 'thorn-gate', title: 'The Thorn Gate', text: 'Briars bar the vault road. Force through, pay the toll, or burn a path.',
    choices: [
      { label: 'Force through — lose 6 HP, gain 70 gold', apply: (run) => { run.hp -= 6; return `Scratched but richer. +${gainGold(run, 70)} gold.`; } },
      { label: 'Pay the toll — 40 gold, heal 10', apply: (run) => {
        if (run.gold >= 40) { run.gold -= 40; run.hp = Math.min(run.maxHp, run.hp + 10); return 'The gatekeeper nods. +10 HP.'; }
        return 'You cannot pay. The briars keep their toll of pride.';
      } },
      { label: 'Burn a path — gain Flame Lash+', apply: (run) => { run.deck.push(cardInstance('flame-lash', true)); return 'Ash clears the way. Gained Flame Lash+.'; } },
    ] },
];
function openEvent(run) {
  run.event = pick(rngOf(run), EVENTS);
  run.screen = 'event';
  log(run, run.event.title);
}
export function chooseEvent(run, index) {
  if (run.screen !== 'event' || !run.event) return run;
  const choice = run.event.choices[index];
  if (choice) log(run, choice.apply(run, rngOf(run)));
  run.event = null;
  if (run.hp <= 0) loseRun(run); else run.screen = 'map';
  return run;
}

function finishScore(run) {
  run.score += Math.max(0, run.hp) * 5 + run.deck.length * 10 + run.relics.length * 60 + run.stats.combos * 25 + run.gold;
}
function loseRun(run) {
  run.hp = Math.max(0, run.hp); run.over = true; run.won = false; run.screen = 'defeat';
  finishScore(run);
  log(run, 'The ledger closes on this run.');
}

// ---- Greedy balance bot: plays the real engine, no UI ----
function botCardValue(run, inst) {
  const c = resolveCard(inst); const b = run.battle;
  let v = (c.dmg || 0) * (c.hits || 1) * 1.2 + (c.block || 0) + (c.burn || 0) * 2.2 + (c.poison || 0) * 2.0
    + (c.draw || 0) * 4 + (c.energy || 0) * 5 + (c.strength || 0) * 6 + (c.weak || 0) * 4 + (c.vuln || 0) * 4
    + (c.heal || 0) * (run.hp < run.maxHp * 0.6 ? 1.1 : 0.3) + (c.gold || 0) * 0.15;
  const intent = currentIntent(run);
  if (intent?.kind === 'attack' && c.block) v += 4; // block the telegraphed hit
  if (!b.suitsThisTurn.includes(c.suit)) v += 3; // chase the Trinity Combo
  return v / (c.cost + 0.6);
}
export function botPlayRun(seedText, difficulty = 'normal') {
  const run = createRun(seedText, difficulty);
  const picked = {};
  let guard = 0;
  while (!run.over && guard++ < 4000) {
    if (run.screen === 'map') {
      const row = run.map[run.step + 1];
      if (!row) break;
      // Prefer shop when rich, rest when hurt, elite when healthy.
      let lane = 0; let best = -Infinity;
      row.forEach((node, i) => {
        let s = { battle: 2, event: 3, shop: run.gold >= 70 ? 6 : 1, rest: run.hp < run.maxHp * 0.55 ? 7 : 2, elite: run.hp > run.maxHp * 0.7 ? 4 : 0, boss: 5 }[node.type] || 0;
        if (s > best) { best = s; lane = i; }
      });
      enterNode(run, lane);
    } else if (run.screen === 'battle') {
      let acted = true;
      while (acted && run.screen === 'battle' && !run.over) {
        const playable = run.battle.hand.filter((c) => canPlay(run, c));
        if (!playable.length) break;
        playable.sort((a, b2) => botCardValue(run, b2) - botCardValue(run, a));
        const top = playable[0];
        if (botCardValue(run, top) <= 0) break;
        picked[top.id] = (picked[top.id] || 0) + 1;
        acted = playCard(run, top.uid);
      }
      if (run.screen === 'battle' && !run.over) endTurn(run);
    } else if (run.screen === 'reward') {
      let bestIndex = -1; let bestValue = 6;
      run.reward.choices.forEach((id, i) => {
        const c = CARD_BY_ID[id];
        const v = (c.dmg || 0) * (c.hits || 1) + (c.block || 0) + (c.burn || 0) * 2 + (c.poison || 0) * 2 + (c.draw || 0) * 4 + (c.strength || 0) * 6;
        if (v > bestValue) { bestValue = v; bestIndex = i; }
      });
      takeReward(run, bestIndex);
    } else if (run.screen === 'shop') {
      let bought = true;
      while (bought) {
        bought = false;
        if (run.hp < run.maxHp * 0.5 && shopHeal(run)) bought = true;
        else if (run.shop.relic && run.gold >= run.shop.relic.price + 40 && shopBuyRelic(run)) bought = true;
        else {
          const i = run.shop.cards.findIndex((item) => run.gold >= item.price && CARD_BY_ID[item.id].rarity !== 'common');
          if (i >= 0 && shopBuyCard(run, i)) bought = true;
        }
      }
      leaveShop(run);
    } else if (run.screen === 'rest') {
      if (run.hp < run.maxHp * 0.6) restHeal(run);
      else {
        const target = run.deck.find((c) => !c.upgraded && CARD_BY_ID[c.id].dmg) || run.deck.find((c) => !c.upgraded);
        if (target) restUpgrade(run, target.uid); else restHeal(run);
      }
    } else if (run.screen === 'event') {
      chooseEvent(run, run.hp < run.maxHp * 0.5 ? 0 : 1);
    } else break;
  }
  return { run, picked, guard };
}
