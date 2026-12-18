// Cekih match engine: four players lesehan on the tikar, seven cards each,
// race to 200 points or six rounds, whichever comes first. Pure and
// seeded, so the same engine drives the browser game and the balance bot.
import {
  makeDeck, shuffled, mulberry32, hashSeed, cardPoints, tutupBonus, cardName,
} from './cards.js';
import {
  classifyMeld, isOpeningMeld, bestMeldSet, pullableWith, layoffFits,
  handPotential,
} from './melds.js';

export const PLAYERS = [
  { name: 'Kamu', role: 'tamu begadang', hue: '#b71c1c', initials: 'KM' },
  { name: 'Pak RT', role: 'ketua meja', hue: '#2e5e4e', initials: 'RT' },
  { name: 'Bang Udin', role: 'tukang kopi', hue: '#6d4c41', initials: 'UD' },
  { name: 'Kang Asep', role: 'jago kandang', hue: '#37474f', initials: 'AS' },
];
export const DIFFICULTIES = {
  santai: { label: 'Relaxed · Santai', blurb: 'AI chats, often slips' },
  normal: { label: 'Normal', blurb: 'AI remembers discards' },
  begadang: { label: 'All-Night · Begadang', blurb: 'Sharp AI, never feeds you' },
};
export const TARGET_SCORE = 200;
export const MAX_ROUNDS = 6;

export function createMatch(seed = 'hajatan-1', difficulty = 'normal') {
  const state = {
    seed: String(seed), difficulty, round: 0, starter: 0,
    players: PLAYERS.map((p) => ({ ...p, hand: [], melds: [], score: 0,
      roundScore: 0, opened: false, tutupCount: 0 })),
    deck: [], discard: [], turn: 0, phase: 'title', // draw|meld|roundEnd|matchEnd
    log: [], lastEvent: null, winner: null, roundWinner: null,
    turnsThisRound: 0, seenDiscards: [], rngState: hashSeed(seed),
  };
  return state;
}

function rng(state) {
  state.rngState = (state.rngState + 0x9e3779b9) >>> 0;
  return mulberry32(state.rngState ^ hashSeed(state.seed + state.round))();
}

export function startRound(state) {
  state.round += 1;
  state.starter = (state.round - 1) % 4;
  const deck = shuffled(makeDeck(), mulberry32(
    hashSeed(`${state.seed}#${state.round}`)));
  state.players.forEach((p, i) => {
    p.hand = deck.slice(i * 7, i * 7 + 7);
    p.melds = []; p.opened = false; p.roundScore = 0;
  });
  state.deck = deck.slice(28);
  state.discard = [];
  state.seenDiscards = [];
  state.turn = state.starter;
  state.phase = 'draw';
  state.turnsThisRound = 0;
  state.roundWinner = null;
  state.lastEvent = { type: 'round', round: state.round };
  log(state, `Round ${state.round} — ${state.players[state.turn].name} leads.`);
  return state;
}

function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 6);
}
export function current(state) { return state.players[state.turn]; }

// The three open discards a player may pull from (top of pile first).
export function openDiscards(state) {
  return state.discard.slice(-3).reverse();
}

export function drawFromDeck(state) {
  if (state.phase !== 'draw' || !state.deck.length) return null;
  const card = state.deck.pop();
  current(state).hand.push(card);
  state.phase = 'meld';
  state.lastEvent = { type: 'draw', player: state.turn, card: card.id };
  log(state, `${current(state).name} draws from the deck.`);
  return card;
}

// Pull one of the three open discards (depth 0 = top). Cards above it come
// along into the hand. Legal only when the pulled card melds at once with
// two or more cards already held.
export function pullDiscard(state, depth) {
  if (state.phase !== 'draw') return null;
  const idx = state.discard.length - 1 - depth;
  if (idx < 0 || depth > 2) return null;
  const card = state.discard[idx];
  const p = current(state);
  if (!pullableWith(p.hand, card, p.opened)) return null;
  const taken = state.discard.splice(idx);
  p.hand.push(...taken);
  state.phase = 'meld';
  state.lastEvent = { type: 'pull', player: state.turn, card: card.id, taken: taken.length };
  log(state, `${p.name} pulls the ${cardName(card)} discard${taken.length > 1 ? ` (+${taken.length - 1} above it)` : ''}!`);
  return card;
}

export function layMeld(state, cardIds) {
  if (state.phase !== 'meld') return null;
  const p = current(state);
  const cards = cardIds.map((id) => p.hand.find((c) => c.id === id)).filter(Boolean);
  if (cards.length !== cardIds.length || !classifyMeld(cards)) return null;
  if (p.hand.length - cards.length < 1) return null; // keep one to discard
  if (!p.opened && !isOpeningMeld(cards)) return null;
  p.hand = p.hand.filter((c) => !cardIds.includes(c.id));
  p.melds.push(cards);
  p.opened = true;
  state.lastEvent = { type: 'meld', player: state.turn, cards: cardIds };
  log(state, `${p.name} lays ${cards.map(cardName).join(' ')}.`);
  return cards;
}

export function layoff(state, cardId, meldIndex) {
  if (state.phase !== 'meld') return null;
  const p = current(state);
  const card = p.hand.find((c) => c.id === cardId);
  if (!card || !p.melds[meldIndex] || p.hand.length < 2) return null;
  if (!layoffFits(card, p.melds[meldIndex])) return null;
  p.hand = p.hand.filter((c) => c.id !== cardId);
  p.melds[meldIndex] = [...p.melds[meldIndex], card];
  state.lastEvent = { type: 'layoff', player: state.turn, card: cardId };
  log(state, `${p.name} adds ${cardName(card)} to a meld.`);
  return card;
}

// Discard ends the turn. Discarding your last card with everything else
// melded is tutup, worth ten times that card. Jokers may only leave the
// hand as the tutup card.
export function discardCard(state, cardId) {
  if (state.phase !== 'meld') return null;
  const p = current(state);
  const card = p.hand.find((c) => c.id === cardId);
  if (!card) return null;
  const isTutup = p.hand.length === 1 && p.melds.length > 0;
  if (card.joker && !isTutup) return null;
  p.hand = p.hand.filter((c) => c.id !== cardId);
  state.discard.push(card);
  state.seenDiscards.push({ player: state.turn, card: card.id });
  state.turnsThisRound += 1;
  if (isTutup) {
    p.tutupCount += 1;
    state.lastEvent = { type: 'tutup', player: state.turn, card: card.id,
      bonus: tutupBonus(card) };
    log(state, `CLOSE! tutup — ${p.name} closes with ${cardName(card)} (+${tutupBonus(card)}).`);
    endRound(state, state.turn, card);
    return card;
  }
  state.lastEvent = { type: 'discard', player: state.turn, card: card.id };
  log(state, `${p.name} discards ${cardName(card)}.`);
  if (!state.deck.length) { endRound(state, null, null); return card; }
  state.turn = (state.turn + 1) % 4;
  state.phase = 'draw';
  return card;
}

// Live score preview: exactly what the round would pay this player if it
// ended right now with no tutup. Melds still in hand count plus too (best
// legal set); only the leftover deadwood is minus, and a stranded joker
// costs 100, not a match-killing 500. roundScores is built on this, so
// the preview on the table can never disagree with the chalkboard.
export function scorePreview(state, playerIdx) {
  const p = state.players[playerIdx];
  const inHand = bestMeldSet(p.hand, p.opened);
  const meldPoints = p.melds.flat().reduce((s, c) => s + cardPoints(c), 0)
    + inHand.points;
  const deadwood = inHand.deadwood.reduce((s, c) =>
    s + (c.joker ? 100 : cardPoints(c)), 0);
  return { meldPoints, deadwood, net: meldPoints - deadwood };
}

// Close preview: if this player can lay every card but one as legal melds
// and discard the last as tutup, the best such close and its exact total
// (laid + in-hand meld points + tutup bonus). Null when no close is on.
export function closePreview(state, playerIdx) {
  const p = state.players[playerIdx];
  const laid = p.melds.flat().reduce((s, c) => s + cardPoints(c), 0);
  let best = null;
  for (const card of p.hand) {
    const rest = p.hand.filter((c) => c.id !== card.id);
    const inHand = bestMeldSet(rest, p.opened);
    if (inHand.deadwood.length) continue;
    if (!p.melds.length && !inHand.melds.length) continue;
    const total = laid + inHand.points + tutupBonus(card);
    if (!best || total > best.total) {
      best = { card, bonus: tutupBonus(card), meldPoints: laid + inHand.points, total };
    }
  }
  return best;
}

export function roundScores(state, tutupPlayer, tutupCard) {
  return state.players.map((p, i) => {
    const bonus = i === tutupPlayer && tutupCard ? tutupBonus(tutupCard) : 0;
    return scorePreview(state, i).net + bonus;
  });
}

function endRound(state, tutupPlayer, tutupCard) {
  const scores = roundScores(state, tutupPlayer, tutupCard);
  state.players.forEach((p, i) => { p.roundScore = scores[i]; p.score += scores[i]; });
  state.roundWinner = tutupPlayer;
  const leader = Math.max(...state.players.map((p) => p.score));
  if (leader >= TARGET_SCORE || state.round >= MAX_ROUNDS) {
    state.phase = 'matchEnd';
    state.winner = state.players.indexOf(
      state.players.reduce((a, b) => (b.score > a.score ? b : a)));
    log(state, `Match over — ${state.players[state.winner].name} wins the night.`);
  } else {
    state.phase = 'roundEnd';
  }
  state.lastEvent = { ...(state.lastEvent || {}), type: state.lastEvent?.type || 'roundEnd',
    scores };
}

// --- AI -------------------------------------------------------------------
// The AI remembers every discard and what each neighbour has laid down, and
// (above Santai) refuses to feed the next player a card they clearly need.
function feedRisk(state, playerIdx, card) {
  if (card.joker) return 999;
  const next = state.players[(playerIdx + 1) % 4];
  let risk = 0;
  for (const meld of next.melds) {
    if (layoffFits(card, meld)) risk += 60;
  }
  // Cards the next player pulled from the discard pile betray their hunt.
  const pulled = state.seenDiscards.length; // memory depth marker
  if (pulled && next.opened) {
    for (const meld of next.melds) {
      const m = classifyMeld(meld);
      if (!m) continue;
      if (m.type === 'kembar' && card.rank === m.rank) risk += 45;
      if (m.type === 'seri' && card.suit === m.suit &&
          (card.rank === m.low - 1 || card.rank === m.high + 1)) risk += 45;
    }
  }
  return risk;
}

function handValue(hand, opened) {
  const best = bestMeldSet(hand, opened, 0);
  const dead = best.deadwood.reduce((s, c) => s + cardPoints(c), 0);
  return best.points * 2 - dead + handPotential(best.deadwood);
}

export function aiTakeTurn(state, level = state.difficulty) {
  const p = current(state);
  const me = state.turn;
  const sloppy = level === 'santai' ? 0.35 : level === 'normal' ? 0.08 : 0;
  // 1) Draw: pull a discard when it clearly improves the hand.
  let pulled = false;
  const options = openDiscards(state)
    .map((card, depth) => ({ card, depth }))
    .filter(({ card }) => pullableWith(p.hand, card, p.opened));
  if (options.length && rng(state) > sloppy) {
    const base = handValue(p.hand, p.opened);
    let bestOpt = null;
    for (const opt of options) {
      const taken = state.discard.slice(state.discard.length - 1 - opt.depth);
      const gain = handValue([...p.hand, ...taken], p.opened) - base;
      if (!bestOpt || gain > bestOpt.gain) bestOpt = { ...opt, gain };
    }
    if (bestOpt && bestOpt.gain > -5) pulled = !!pullDiscard(state, bestOpt.depth);
  }
  if (!pulled) drawFromDeck(state);
  if (state.phase !== 'meld') return; // deck ran dry
  // 2) Lay every meld worth laying, keeping one card to discard. Prefer a
  //    line that leaves a fat tutup card when the hand can close.
  for (let guard = 0; guard < 6; guard++) {
    const best = bestMeldSet(p.hand, p.opened, 1);
    if (!best.melds.length) break;
    let laid = false;
    for (const meld of best.melds) {
      if (layMeld(state, meld.map((c) => c.id))) laid = true;
    }
    if (!laid) break;
  }
  // Lay off loose cards onto own melds.
  for (let guard = 0; guard < 6 && p.hand.length > 1; guard++) {
    let moved = false;
    for (const card of [...p.hand]) {
      if (p.hand.length <= 1) break;
      const idx = p.melds.findIndex((m) => layoffFits(card, m));
      if (idx >= 0 && layoff(state, card.id, idx)) moved = true;
    }
    if (!moved) break;
  }
  // 3) Discard: tutup if possible, else least useful, least feeding.
  if (p.hand.length === 1 && p.melds.length) {
    discardCard(state, p.hand[0].id);
    return;
  }
  let choice = null;
  for (const card of p.hand) {
    if (card.joker) continue;
    const rest = p.hand.filter((c) => c.id !== card.id);
    let value = handValue(rest, p.opened) - cardPoints(card) * 0.4;
    if (level !== 'santai') value -= feedRisk(state, me, card);
    if (level === 'santai') value += rng(state) * 30;
    if (!choice || value > choice.value) choice = { card, value };
  }
  discardCard(state, (choice || { card: p.hand[0] }).card.id);
}

// --- Balance bot ------------------------------------------------------------
export function simulateHand(seed, level = 'normal') {
  const state = createMatch(seed, level);
  state.round = hashSeed(seed) % 4; // rotate the starter seat, as in a match
  startRound(state);
  let guard = 0;
  while (state.phase !== 'roundEnd' && state.phase !== 'matchEnd' && guard < 400) {
    aiTakeTurn(state, level);
    guard++;
  }
  return { state, turns: state.turnsThisRound, softlock: guard >= 400,
    tutup: state.roundWinner };
}

export function simulateMatch(seed, level = 'normal') {
  const state = createMatch(seed, level);
  startRound(state);
  let guard = 0;
  while (state.phase !== 'matchEnd' && guard < 40) {
    let inner = 0;
    while (state.phase === 'draw' || state.phase === 'meld') {
      aiTakeTurn(state, level);
      if (++inner > 400) break;
    }
    if (state.phase === 'roundEnd') startRound(state);
    guard++;
  }
  return state;
}
