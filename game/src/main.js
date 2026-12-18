// Cekih input + turn flow: click cards to select, pull glowing discards,
// lay melds, discard to end the turn. AI neighbours play with a pause so
// you can watch the buangan go around the tikar.
import {
  createMatch, startRound, drawFromDeck, pullDiscard, layMeld, layoff,
  discardCard, aiTakeTurn,
} from './engine.js';
import { gameHTML, titleHTML, cardHTML, cardBackHTML } from './render.js';
import { CARD_BY_ID, sortHand } from './cards.js';
import { classifyMeld, isOpeningMeld, layoffFits } from './melds.js';
import { sfx, setMuted } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const ui = {
  screen: 'title', seed: params.get('seed') || 'hajatan-1',
  difficulty: 'normal', selected: new Set(), sorted: true,
  busy: false, message: '', muted: false,
};
let state = createMatch(ui.seed, ui.difficulty);

function fit() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  app.style.transform = `scale(${scale})`;
}
addEventListener('resize', fit); fit();

function render() {
  app.innerHTML = ui.screen === 'title' ? titleHTML(ui) : gameHTML(state, ui);
  window.__cekih = {
    phase: state.phase, turn: state.turn, round: state.round,
    hand: state.players[0].hand.map((c) => c.id),
    melds: state.players.map((p) => p.melds.length),
    scores: state.players.map((p) => p.score),
    deck: state.deck.length, discard: state.discard.map((c) => c.id),
    winner: state.winner, screen: ui.screen,
  };
}

function fly(fromEl, toEl, html) {
  if (!fromEl || !toEl) return;
  const a = fromEl.getBoundingClientRect(); const b = toEl.getBoundingClientRect();
  const appBox = app.getBoundingClientRect();
  const scale = appBox.width / 1280;
  const ghost = document.createElement('div');
  ghost.className = 'fly';
  ghost.innerHTML = html;
  ghost.style.left = `${(a.left - appBox.left) / scale}px`;
  ghost.style.top = `${(a.top - appBox.top) / scale}px`;
  app.appendChild(ghost);
  requestAnimationFrame(() => {
    ghost.style.left = `${(b.left - appBox.left) / scale}px`;
    ghost.style.top = `${(b.top - appBox.top) / scale}px`;
    ghost.style.transform = 'rotate(6deg) scale(.92)';
    ghost.style.opacity = '.25';
  });
  setTimeout(() => ghost.remove(), 480);
}

function say(text) { ui.message = text; }

function afterHumanAction() {
  ui.selected.clear(); ui.message = '';
  render();
  if (state.phase === 'roundEnd' || state.phase === 'matchEnd') {
    if (state.lastEvent?.type === 'tutup') { sfx.tutup(); sfx.gong(); }
    return;
  }
  if (state.turn !== 0) runAiTurns();
}

function runAiTurns() {
  ui.busy = true; render();
  const step = () => {
    if (state.turn === 0 || state.phase === 'roundEnd' || state.phase === 'matchEnd') {
      ui.busy = false; render();
      if (state.lastEvent?.type === 'tutup' &&
          (state.phase === 'roundEnd' || state.phase === 'matchEnd')) { sfx.tutup(); sfx.gong(); }
      return;
    }
    const seatEl = app.querySelector(`.seat.${['bottom', 'top', 'left', 'right'][state.turn]}`);
    aiTakeTurn(state);
    render();
    const ev = state.lastEvent;
    if (ev && (ev.type === 'discard' || ev.type === 'tutup')) {
      sfx.discard();
      fly(seatEl, app.querySelector('.discard-row'),
        cardHTML(CARD_BY_ID[ev.card], { size: 'mid' }));
    } else if (ev?.type === 'pull') sfx.pull();
    else sfx.draw();
    setTimeout(step, 520);
  };
  setTimeout(step, 340);
}

function humanDraw(kind, depth) {
  if (ui.busy || state.turn !== 0 || state.phase !== 'draw') return;
  const fromEl = kind === 'deck'
    ? app.querySelector('.deckpile .card')
    : app.querySelectorAll('.discard-row .card')[depth];
  const card = kind === 'deck' ? drawFromDeck(state) : pullDiscard(state, depth);
  if (!card) { sfx.error(); say(kind === 'deck' ? 'Deck is empty.' : 'That discard cannot be pulled yet — it must meld at once with 2+ cards in hand.'); render(); return; }
  if (kind === 'deck') sfx.draw(); else sfx.pull();
  render();
  fly(fromEl, app.querySelector('.hand'), kind === 'deck'
    ? cardBackHTML({ size: 'mid' }) : cardHTML(card, { size: 'mid' }));
}

function humanMeld() {
  const ids = [...ui.selected];
  const cards = ids.map((id) => CARD_BY_ID[id]);
  const me = state.players[0];
  if (ids.length === 1 && me.melds.some((m) => layoffFits(cards[0], m))) {
    const idx = me.melds.findIndex((m) => layoffFits(cards[0], m));
    if (layoff(state, ids[0], idx)) { sfx.meld(); afterHumanActionSoft(); return; }
  }
  if (!classifyMeld(cards)) {
    sfx.error(); say('Not a legal meld. Run: 3+ consecutive, one suit (no Ace). Set: 3–4 of a rank.'); render(); return;
  }
  if (!me.opened && !isOpeningMeld(cards)) {
    sfx.error(); say('First meld must be a pure run without a joker, or a set of Aces.'); render(); return;
  }
  if (me.hand.length - ids.length < 1) {
    sfx.error(); say('Keep 1 card to discard — that is your closing card.'); render(); return;
  }
  if (layMeld(state, ids)) { sfx.meld(); afterHumanActionSoft(); }
}
function afterHumanActionSoft() { ui.selected.clear(); ui.message = ''; render(); }

function humanDiscard() {
  const [id] = [...ui.selected];
  const card = CARD_BY_ID[id];
  const me = state.players[0];
  if (card.joker && me.hand.length > 1) {
    sfx.error(); say('A joker cannot be discarded — except as your closing card.'); render(); return;
  }
  const fromEl = app.querySelector(`.hand .card[data-card="${id}"]`);
  if (discardCard(state, id)) {
    sfx.discard(); render();
    fly(fromEl, app.querySelector('.discard-row'), cardHTML(card, { size: 'mid' }));
    afterHumanAction();
  }
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (action === 'difficulty') { ui.difficulty = el.dataset.diff; render(); }
  else if (action === 'start') {
    const input = document.getElementById('seed-input');
    ui.seed = (input?.value || 'hajatan-1').trim() || 'hajatan-1';
    state = createMatch(ui.seed, ui.difficulty);
    startRound(state);
    state.players[0].hand = sortHand(state.players[0].hand);
    ui.screen = 'game'; ui.selected.clear(); ui.message = '';
    sfx.pull(); render();
    if (state.turn !== 0) runAiTurns();
  }
  else if (action === 'draw') humanDraw('deck');
  else if (action === 'pull') humanDraw('pull', Number(el.dataset.depth));
  else if (action === 'card') {
    if (ui.busy || state.turn !== 0 || state.phase !== 'meld') return;
    const id = el.dataset.card;
    if (ui.selected.has(id)) ui.selected.delete(id); else ui.selected.add(id);
    sfx.draw(); render();
  }
  else if (action === 'meld') humanMeld();
  else if (action === 'discard') humanDiscard();
  else if (action === 'sort') {
    ui.sorted = !ui.sorted;
    state.players[0].hand = sortHand(state.players[0].hand);
    render();
  }
  else if (action === 'mute') { ui.muted = !ui.muted; setMuted(ui.muted); render(); }
  else if (action === 'next-round') {
    startRound(state);
    state.players[0].hand = sortHand(state.players[0].hand);
    ui.selected.clear(); ui.message = ''; render();
    if (state.turn !== 0) runAiTurns();
  }
  else if (action === 'rematch') {
    state = createMatch(`${ui.seed}-lagi`, ui.difficulty);
    ui.seed = state.seed;
    startRound(state);
    state.players[0].hand = sortHand(state.players[0].hand);
    ui.selected.clear(); render();
    if (state.turn !== 0) runAiTurns();
  }
  else if (action === 'title') { ui.screen = 'title'; render(); }
});

addEventListener('keydown', (event) => {
  if (ui.screen !== 'game') return;
  const key = event.key.toLowerCase();
  if (key === 'd') humanDraw('deck');
  else if (key === 's') { state.players[0].hand = sortHand(state.players[0].hand); render(); }
  else if (key === 'm' && ui.selected.size >= 1) humanMeld();
  else if (key === 'enter' && ui.selected.size === 1) humanDiscard();
  else if (/^[1-9]$/.test(key)) {
    const card = state.players[0].hand[Number(key) - 1];
    if (card && state.phase === 'meld' && state.turn === 0) {
      if (ui.selected.has(card.id)) ui.selected.delete(card.id);
      else ui.selected.add(card.id);
      render();
    }
  }
});

// --- staged screenshot states (real engine states, arranged mid-night) ---
function stage(shot) {
  const C = (id) => CARD_BY_ID[id];
  state = createMatch(ui.seed, 'normal');
  startRound(state);
  ui.screen = 'game';
  const [me, rt, udin, asep] = state.players;
  if (shot === 'cover') {
    // v5 cover: the close moment itself — you hold two runs and the ace,
    // both meld trays full, every rival has melded, and the panel shows
    // the exact winning close (+240) before you touch a card.
    state.round = 3; state.turn = 0; state.phase = 'meld';
    me.score = 145; rt.score = 120; udin.score = 85; asep.score = 170;
    me.melds = [['hati-4', 'hati-5', 'hati-6'].map(C),
      ['sekop-9', 'wajik-9', 'keriting-9'].map(C)]; me.opened = true;
    me.hand = ['hati-7', 'hati-8', 'joker-1', 'hati-10', 'hati-11', 'hati-12', 'wajik-1'].map(C);
    rt.melds = [['hati-13', 'wajik-13', 'keriting-13'].map(C)]; rt.opened = true;
    rt.hand = ['sekop-3', 'sekop-10', 'wajik-6', 'keriting-4', 'hati-2'].map(C);
    rt.tutupCount = 1;
    udin.melds = [['sekop-5', 'sekop-6', 'sekop-7'].map(C)]; udin.opened = true;
    udin.hand = ['wajik-12', 'keriting-8', 'sekop-1', 'wajik-3', 'keriting-6', 'sekop-12'].map(C);
    asep.melds = [['sekop-11', 'wajik-11', 'keriting-11'].map(C)]; asep.opened = true;
    asep.hand = ['sekop-8', 'hati-3', 'wajik-8', 'keriting-2'].map(C);
    asep.tutupCount = 1;
    state.discard = ['wajik-2', 'keriting-3', 'keriting-12'].map(C);
    state.deck = state.deck.slice(0, 14);
    state.log = ['Kang Asep lays J♠ J♦ J♣.', 'Bang Udin lays 5♠ 6♠ 7♠.', 'Pak RT draws from the deck.'];
    ui.message = 'Your turn: two runs in hand — lay them, then close with A♦ for +240.';
  } else if (shot === 'victory' || shot === 'defeat') {
    state.round = 6; state.phase = 'matchEnd';
    const win = shot === 'victory';
    me.score = win ? 335 : 215; rt.score = 260; udin.score = 190; asep.score = win ? 285 : 320;
    me.roundScore = win ? 190 : 35; rt.roundScore = 40; udin.roundScore = -25;
    asep.roundScore = win ? 55 : 160;
    me.tutupCount = win ? 3 : 1; rt.tutupCount = 1; asep.tutupCount = win ? 1 : 3;
    state.winner = win ? 0 : 3;
    me.melds = [['hati-5', 'hati-6', 'hati-7'].map(C), ['sekop-9', 'wajik-9', 'keriting-9'].map(C)];
    me.hand = [];
    rt.hand = ['sekop-3', 'hati-10'].map(C);
    udin.hand = ['wajik-11', 'keriting-8', 'hati-12'].map(C);
    asep.hand = ['hati-11'].map(C);
    state.discard = ['keriting-12', 'joker-1'].map(C);
    state.deck = state.deck.slice(0, 9);
    state.lastEvent = { type: 'tutup', player: win ? 0 : 3, card: 'joker-1', bonus: 500 };
    state.log = [win ? 'CLOSE! You close with the Joker (+500).' : 'CLOSE! Kang Asep closes with the Joker (+500).'];
  }
  render();
}

const shot = params.get('shot');
if (shot === 'title') { ui.screen = 'title'; render(); }
else if (shot) stage(shot);
else render();
