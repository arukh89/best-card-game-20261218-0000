// Emberledger entry point: input, screen routing, staged screenshot states.
// All rules live in engine.js; this file only turns clicks and keys into
// engine calls and re-renders.
import {
  canPlay, chooseEvent, createRun, endTurn, enterNode, leaveShop, playCard,
  restHeal, restUpgrade, shopBuyCard, shopBuyRelic, shopHeal, shopRemove,
  startBattle, takeReward, cardInstance, gainRelic,
} from './engine.js';
import { battleHtml, endHtml, eventHtml, helpHtml, mapHtml, restHtml, rewardHtml, shopHtml, titleHtml } from './render.js';
import { isMuted, setMuted, sfx } from './audio.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const ui = { screen: 'title', difficulty: 'normal', seed: params.get('seed') || 'ember-1', help: false, muted: false, message: '' };
let run = null;

function render() {
  let html = '';
  if (ui.screen === 'title' || !run) html = titleHtml(ui);
  else if (run.screen === 'map') html = mapHtml(run, ui);
  else if (run.screen === 'battle') html = battleHtml(run, ui);
  else if (run.screen === 'reward') html = rewardHtml(run, ui);
  else if (run.screen === 'shop') html = shopHtml(run, ui);
  else if (run.screen === 'rest') html = restHtml(run, ui);
  else if (run.screen === 'event') html = eventHtml(run, ui);
  else html = endHtml(run, ui);
  app.innerHTML = html + (ui.help ? helpHtml() : '');
  const last = run?.log?.[run.log.length - 1];
  if (status && last) status.textContent = last;
  // Probe for automated playtests: real state, readable from the console.
  window.__emberledger = { run, ui, screen: run ? run.screen : 'title' };
}

function floaters(events) {
  for (const event of events || []) {
    if (event.kind !== 'enemy-damage' && event.kind !== 'player-damage') continue;
    if (!event.amount) continue;
    const el = document.createElement('div');
    el.className = `floater${event.kind === 'player-damage' ? ' hurt' : ''}`;
    el.textContent = `-${event.amount}`;
    const target = document.querySelector(event.kind === 'player-damage' ? '.player-panel' : '.enemy-hero');
    const rect = target?.getBoundingClientRect();
    el.style.left = `${rect ? rect.left + rect.width / 2 - 20 : innerWidth / 2}px`;
    el.style.top = `${rect ? rect.top + 24 : 180}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1050);
    if (target) { target.classList.remove('shake'); void target.offsetWidth; target.classList.add('shake'); }
  }
}

function startRun() {
  const input = document.getElementById('seed-input');
  ui.seed = (input?.value || ui.seed || 'ember-1').trim() || 'ember-1';
  run = createRun(ui.seed, ui.difficulty);
  ui.screen = 'game'; ui.message = '';
  sfx('turn'); render();
}

function doPlay(uid) {
  if (!run?.battle) return;
  const inst = run.battle.hand.find((c) => c.uid === uid);
  if (!inst || !canPlay(run, inst)) { ui.message = 'Not enough energy for that card.'; render(); return; }
  playCard(run, uid);
  const events = run.battle?.lastEvents || [];
  sfx(events.some((e) => e.kind === 'combo') ? 'combo' : 'play');
  if (run.screen === 'victory') sfx('win');
  ui.message = '';
  render(); floaters(events);
}

function doEndTurn() {
  if (!run?.battle) return;
  endTurn(run);
  const events = run.battle?.lastEvents || [];
  sfx(run.screen === 'defeat' ? 'lose' : 'hit');
  ui.message = run.screen === 'battle' ? `Turn ${run.battle.turn}. Counter the NEXT intent.` : '';
  render(); floaters(events);
}

app.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  const index = button.dataset.index;
  if (action === 'start' || action === 'again') startRun();
  else if (action === 'title') { ui.screen = 'title'; run = null; render(); }
  else if (action === 'difficulty') { ui.difficulty = index; sfx('click'); render(); }
  else if (action === 'help') { ui.help = !ui.help; render(); }
  else if (action === 'sound') { ui.muted = !isMuted(); setMuted(ui.muted); render(); }
  else if (action === 'node') { enterNode(run, Number(index)); sfx('turn'); render(); }
  else if (action === 'play') doPlay(Number(button.dataset.uid));
  else if (action === 'end-turn') doEndTurn();
  else if (action === 'reward') { takeReward(run, Number(index)); sfx('coin'); render(); }
  else if (action === 'buy-card') { if (shopBuyCard(run, Number(index))) sfx('coin'); render(); }
  else if (action === 'buy-relic') { if (shopBuyRelic(run)) sfx('coin'); render(); }
  else if (action === 'shop-heal') { if (shopHeal(run)) sfx('coin'); render(); }
  else if (action === 'shop-remove') { if (shopRemove(run, Number(button.dataset.uid))) sfx('coin'); render(); }
  else if (action === 'leave-shop') { leaveShop(run); render(); }
  else if (action === 'rest-heal') { restHeal(run); render(); }
  else if (action === 'rest-upgrade') { if (restUpgrade(run, Number(button.dataset.uid))) sfx('combo'); render(); }
  else if (action === 'event') { chooseEvent(run, Number(index)); if (run.screen === 'defeat') sfx('lose'); render(); }
});

document.addEventListener('keydown', (event) => {
  if (event.target.tagName === 'INPUT') { if (event.key === 'Enter') startRun(); return; }
  const key = event.key.toLowerCase();
  if (key === 'h') { ui.help = !ui.help; render(); return; }
  if (ui.help) { if (key === 'escape') { ui.help = false; render(); } return; }
  if (!run) { if (key === 'enter' || key === ' ') startRun(); return; }
  if (run.screen === 'battle') {
    if (key === 'e' || key === ' ') { event.preventDefault(); doEndTurn(); }
    else if (/^[1-8]$/.test(key)) {
      const inst = run.battle.hand[Number(key) - 1];
      if (inst) doPlay(inst.uid);
    }
  } else if (run.screen === 'map' && /^[1-3]$/.test(key)) {
    enterNode(run, Number(key) - 1); render();
  }
});

// ---- Staged screenshot states (?shot=cover|title|victory|defeat) ----
// Real renders of the shipped UI in a rich mid-run state, like the kit
// starter's shots. No compositing: the browser draws exactly this.
function stagedRun(kind) {
  run = createRun(params.get('seed') || 'ember-1', 'normal');
  ui.screen = 'game';
  run.deck.push(...['flame-lash', 'deep-current', 'expose-root', 'glacier-wall', 'wildfire', 'sap-drain'].map((id) => cardInstance(id)));
  run.deck[0].upgraded = true;
  gainRelic(run, 'ember-pendant'); gainRelic(run, 'tide-charm'); gainRelic(run, 'ledger-seal');
  run.gold = 187;
  if (kind === 'cover') {
    run.step = 5; run.hp = 43;
    run.map.forEach((row, i) => { if (i <= 5) row[0].done = true; });
    startBattle(run, { type: 'elite', zone: 1, step: 5, lane: 0 });
    const b = run.battle;
    b.enemyMaxHp = 118; b.enemyHp = 52; b.enemyBlock = 6;
    b.enemyBurn = 3; b.enemyPoison = 4; b.enemyVuln = 1;
    b.playerBlock = 12; b.playerStrength = 2; b.energy = 3; b.turn = 4;
    b.suitsThisTurn = ['ember', 'tide'];
    b.hand = ['pyre-blast', 'tidal-crown', 'queen-of-thorns', 'cinder-jab', 'mirror-tide'].map((id) => cardInstance(id));
    b.discard = run.deck.slice(0, 6); b.exhausted = run.deck.slice(6, 7);
    b.drawPile = run.deck.slice(7);
    run.log = ['Drowned Queen hexes you.', 'Played Flame Lash. Burn 4 applied.', 'TRINITY COMBO armed: play a ◆ Thorn card!', 'Her NEXT intent: Attack 11 ×2 — block or finish her.'];
    ui.message = 'Play Queen of Thorns ◆ to complete the Trinity Combo!';
  } else {
    run.step = kind === 'victory' ? 8 : 7;
    run.map.forEach((row, i) => { if (i <= run.step) row[0].done = true; });
    run.hp = kind === 'victory' ? 27 : 0;
    run.over = true; run.won = kind === 'victory';
    run.screen = kind;
    run.score = kind === 'victory' ? 2845 : 1410;
    run.stats = { battles: kind === 'victory' ? 7 : 6, elites: 2, cardsPlayed: 68, damageDealt: 812, damageTaken: 74, combos: 9, goldEarned: 486, turns: 31 };
    if (kind === 'victory') { gainRelic(run, 'crown-shard'); run.hp = 27; }
  }
  render();
}

const shot = params.get('shot');
if (shot === 'cover' || shot === 'victory' || shot === 'defeat') stagedRun(shot);
else render();
