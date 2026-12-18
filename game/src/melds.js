// Cekih meld rules (remi kampung): a seri is 3+ consecutive cards of one
// suit, 2-10 or J-Q-K, the As never joins a seri. A kembar/set is 3-4 cards
// of one rank. Jokers are wild inside a meld, but the FIRST meld a player
// lays must be a pure seri without a joker, or a set of As.
import { cardPoints } from './cards.js';

export function classifyMeld(cards) {
  if (!cards || cards.length < 3) return null;
  const jokers = cards.filter((c) => c.joker);
  const real = cards.filter((c) => !c.joker);
  if (real.length < 2) return null;
  // Kembar: one rank, distinct suits, at most four cards.
  const sameRank = real.every((c) => c.rank === real[0].rank);
  const distinctSuits = new Set(real.map((c) => c.suit)).size === real.length;
  if (sameRank && distinctSuits && cards.length <= 4) {
    return { type: 'kembar', rank: real[0].rank, jokers: jokers.length,
      pure: jokers.length === 0, points: sumPoints(cards) };
  }
  // Seri: one suit, ranks 2..13 consecutive, jokers fill the gaps.
  const sameSuit = real.every((c) => c.suit === real[0].suit);
  const ranks = real.map((c) => c.rank).sort((a, b) => a - b);
  const noAce = ranks[0] >= 2;
  const noDup = new Set(ranks).size === ranks.length;
  if (sameSuit && noAce && noDup) {
    const span = ranks[ranks.length - 1] - ranks[0] + 1;
    if (span <= cards.length && ranks[0] + cards.length - 1 <= 13) {
      return { type: 'seri', suit: real[0].suit, low: ranks[0],
        high: ranks[0] + cards.length - 1, jokers: jokers.length,
        pure: jokers.length === 0 && span === cards.length,
        points: sumPoints(cards) };
    }
  }
  return null;
}
function sumPoints(cards) { return cards.reduce((s, c) => s + cardPoints(c), 0); }

// A meld may open a player's table only if it is a pure seri (no joker)
// or a set of As.
export function isOpeningMeld(cards) {
  const m = classifyMeld(cards);
  if (!m) return false;
  if (m.type === 'seri') return m.pure;
  return m.rank === 1 && m.jokers === 0;
}

// Every candidate meld hiding in a hand. Hands stay small (7 plus pulled
// discards), so generating seri windows and rank groups is plenty.
export function candidateMelds(hand) {
  const out = [];
  const seen = new Set();
  const push = (cards) => {
    if (cards.length < 3) return;
    const key = cards.map((c) => c.id).sort().join(',');
    if (seen.has(key) || !classifyMeld(cards)) return;
    seen.add(key);
    out.push(cards);
  };
  const jokers = hand.filter((c) => c.joker);
  const real = hand.filter((c) => !c.joker);
  // Kembar groups, with and without one joker.
  for (let rank = 1; rank <= 13; rank++) {
    const group = real.filter((c) => c.rank === rank);
    if (group.length >= 3) {
      push(group);
      for (let i = 0; i < group.length; i++) push(group.filter((_, j) => j !== i));
    }
    if (group.length === 2 && jokers.length) push([...group, jokers[0]]);
    if (group.length === 3 && jokers.length) push([...group, jokers[0]]);
  }
  // Seri windows per suit, plain and joker-filled.
  for (const suit of ['hati', 'wajik', 'sekop', 'keriting']) {
    const byRank = new Map(real.filter((c) => c.suit === suit).map((c) => [c.rank, c]));
    for (let low = 2; low <= 11; low++) {
      for (let len = 3; len <= 6 && low + len - 1 <= 13; len++) {
        const window = [];
        let missing = 0;
        for (let r = low; r < low + len; r++) {
          if (byRank.has(r)) window.push(byRank.get(r)); else missing++;
        }
        if (missing === 0) push(window);
        if (missing === 1 && jokers.length && window.length >= 2) push([...window, jokers[0]]);
        if (missing === 2 && jokers.length === 2 && window.length >= 2) push([...window, ...jokers]);
      }
    }
  }
  return out;
}

// Best set of non-overlapping melds in a hand: most melded points, then
// least deadwood. When the player has not opened yet, the set must contain
// an opening meld. `keep` cards must stay unmelded (the discard to come).
export function bestMeldSet(hand, opened, keep = 0) {
  const candidates = candidateMelds(hand);
  let best = { melds: [], melded: [], deadwood: [...hand], points: 0 };
  const used = new Set();
  const chosen = [];
  function score() {
    const melded = chosen.flat();
    const deadwood = hand.filter((c) => !used.has(c.id));
    if (deadwood.length < keep) return;
    if (!opened && chosen.length && !chosen.some(isOpeningMeld)) return;
    const points = melded.reduce((s, c) => s + cardPoints(c), 0);
    const dead = deadwood.reduce((s, c) => s + cardPoints(c), 0);
    const bestDead = best.deadwood.reduce((s, c) => s + cardPoints(c), 0);
    if (points > best.points || (points === best.points && dead < bestDead)) {
      best = { melds: chosen.map((m) => [...m]), melded, deadwood, points };
    }
  }
  function walk(i) {
    score();
    if (i >= candidates.length) return;
    const cand = candidates[i];
    if (cand.every((c) => !used.has(c.id))) {
      cand.forEach((c) => used.add(c.id));
      chosen.push(cand);
      walk(i + 1);
      chosen.pop();
      cand.forEach((c) => used.delete(c.id));
    }
    walk(i + 1);
  }
  walk(0);
  return best;
}

// Can this discard be pulled? It must land straight into a meld with at
// least two cards already in hand (the village rule that makes the three
// open discards a real decision instead of free cards).
export function pullableWith(hand, card, opened) {
  const rest = hand.filter((c) => c.id !== card.id);
  for (const cand of candidateMelds([...rest, card])) {
    if (!cand.some((c) => c.id === card.id)) continue;
    if (cand.filter((c) => c.id !== card.id).length < 2) continue;
    if (!opened && !isOpeningMeld(cand) &&
        !candidateMelds(rest).some(isOpeningMeld)) continue;
    return cand;
  }
  return null;
}

// Cards that could join a meld already on the table (layoff), own melds.
export function layoffFits(card, meldCards) {
  return classifyMeld([...meldCards, card]) !== null;
}

// Near-meld potential: pairs and suited neighbours are worth keeping.
export function handPotential(hand) {
  let value = 0;
  const real = hand.filter((c) => !c.joker);
  value += hand.filter((c) => c.joker).length * 14;
  for (let i = 0; i < real.length; i++) {
    for (let j = i + 1; j < real.length; j++) {
      const a = real[i]; const b = real[j];
      if (a.rank === b.rank) value += a.rank === 1 ? 9 : 7;
      if (a.suit === b.suit && a.rank >= 2 && b.rank >= 2) {
        const gap = Math.abs(a.rank - b.rank);
        if (gap === 1) value += 8;
        else if (gap === 2) value += 4;
      }
    }
  }
  return value;
}
