// Cekih deck: a standard 52-card remi deck plus two jokers, the way it is
// played at the hajatan table. Suits differ by colour AND shape so a card
// stays readable at thumbnail size.
export const SUITS = [
  { id: 'hati', glyph: '♥', color: '#c62828', name: 'Hati' },
  { id: 'wajik', glyph: '♦', color: '#e65100', name: 'Wajik' },
  { id: 'sekop', glyph: '♠', color: '#1a237e', name: 'Sekop' },
  { id: 'keriting', glyph: '♣', color: '#1b5e20', name: 'Keriting' },
];
export const SUIT_BY_ID = Object.fromEntries(SUITS.map((s) => [s.id, s]));
// rank: 1 = As, 2..10 pip, 11 J, 12 Q, 13 K. Joker rank 0.
export const RANK_LABEL = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
export function rankLabel(rank) { return RANK_LABEL[rank] || String(rank); }

export function makeDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({ id: `${suit.id}-${rank}`, suit: suit.id, rank, joker: false });
    }
  }
  deck.push({ id: 'joker-1', suit: 'joker', rank: 0, joker: true });
  deck.push({ id: 'joker-2', suit: 'joker', rank: 0, joker: true });
  return deck;
}
export const CARD_BY_ID = Object.fromEntries(makeDeck().map((c) => [c.id, c]));

// Round scoring value of one card, in a meld (plus) or left in hand (minus).
export function cardPoints(card) {
  if (card.joker) return 25;
  if (card.rank === 1) return 15;
  if (card.rank >= 11) return 10;
  return 5;
}
// Tutup bonus is ten times the closing card: 2-10 = 50, JQK = 100,
// As = 150, joker = 500. The village table goes quiet for a joker tutup.
export function tutupBonus(card) {
  if (card.joker) return 500;
  if (card.rank === 1) return 150;
  if (card.rank >= 11) return 100;
  return 50;
}
export function cardName(card) {
  if (card.joker) return 'Joker';
  return `${rankLabel(card.rank)}${SUIT_BY_ID[card.suit].glyph}`;
}

// Deterministic seeded RNG so a seed typed on the title screen replays the
// exact same night, and the balance bot can run thousands of fair hands.
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < String(text).length; i++) {
    h ^= String(text).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled(deck, rng) {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function sortHand(hand) {
  const suitOrder = { hati: 0, wajik: 1, sekop: 2, keriting: 3, joker: 4 };
  return [...hand].sort((a, b) =>
    suitOrder[a.suit] - suitOrder[b.suit] || a.rank - b.rank);
}
