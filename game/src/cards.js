// Emberledger card catalogue: 36 original cards in three suits that combine.
// Ember burns, Tide blocks and draws, Thorn weakens and poisons. Playing all
// three suits in one turn triggers the Trinity Combo (see engine.js).
export const SUITS = {
  ember: { name: 'Ember', shape: '▲', color: '#ff7a3c', deep: '#7a2408', role: 'Burn & burst' },
  tide: { name: 'Tide', shape: '●', color: '#39c2d7', deep: '#0b4a5e', role: 'Block & draw' },
  thorn: { name: 'Thorn', shape: '◆', color: '#9be15d', deep: '#2d5a16', role: 'Poison & weaken' },
};

// Fields: dmg per hit, hits, block, draw, energy, burn, poison, weak, vuln,
// strength, heal, gold, exhaust (removed for the battle), all (hits resolve
// the same), text is the readable rules line shown on the card face.
export const CARDS = [
  // ---- Ember: burst damage and burn that ticks every enemy turn ----
  { id: 'ember-strike', name: 'Ember Strike', suit: 'ember', cost: 1, rarity: 'starter', dmg: 7, text: 'Deal 7 damage.' },
  { id: 'cinder-jab', name: 'Cinder Jab', suit: 'ember', cost: 0, rarity: 'common', dmg: 4, burn: 1, text: 'Deal 4. Apply 1 Burn.' },
  { id: 'flame-lash', name: 'Flame Lash', suit: 'ember', cost: 1, rarity: 'common', dmg: 5, burn: 3, text: 'Deal 5. Apply 3 Burn.' },
  { id: 'twin-sparks', name: 'Twin Sparks', suit: 'ember', cost: 1, rarity: 'common', dmg: 4, hits: 2, text: 'Deal 4 damage twice.' },
  { id: 'kindle', name: 'Kindle', suit: 'ember', cost: 0, rarity: 'common', energy: 1, burn: 3, draw: 1, exhaust: true, text: '+1 Energy. 3 Burn. Draw 1. Exhaust.' },
  { id: 'pyre-blast', name: 'Pyre Blast', suit: 'ember', cost: 2, rarity: 'uncommon', dmg: 14, burn: 2, text: 'Deal 14. Apply 2 Burn.' },
  { id: 'ashen-rage', name: 'Ashen Rage', suit: 'ember', cost: 1, rarity: 'uncommon', strength: 2, text: 'Gain 2 Strength.' },
  { id: 'wildfire', name: 'Wildfire', suit: 'ember', cost: 2, rarity: 'uncommon', burn: 6, draw: 1, text: 'Apply 6 Burn. Draw 1.' },
  { id: 'meteor-ledger', name: 'Meteor Ledger', suit: 'ember', cost: 3, rarity: 'rare', dmg: 24, text: 'Deal 24 damage.' },
  { id: 'phoenix-debt', name: 'Phoenix Debt', suit: 'ember', cost: 2, rarity: 'rare', dmg: 10, heal: 6, exhaust: true, text: 'Deal 10. Heal 6. Exhaust.' },
  { id: 'spark-dividend', name: 'Spark Dividend', suit: 'ember', cost: 1, rarity: 'uncommon', dmg: 6, gold: 8, text: 'Deal 6. Gain 8 gold.' },
  { id: 'furnace-heart', name: 'Furnace Heart', suit: 'ember', cost: 1, rarity: 'rare', strength: 1, burn: 2, draw: 1, text: '+1 Strength. 2 Burn. Draw 1.' },
  // ---- Tide: block, draw, energy and tempo ----
  { id: 'tide-guard', name: 'Tide Guard', suit: 'tide', cost: 1, rarity: 'starter', block: 8, text: 'Gain 8 Block.' },
  { id: 'ripple', name: 'Ripple', suit: 'tide', cost: 0, rarity: 'common', block: 4, draw: 1, text: 'Gain 4 Block. Draw 1.' },
  { id: 'undertow', name: 'Undertow', suit: 'tide', cost: 1, rarity: 'common', dmg: 5, block: 5, text: 'Deal 5. Gain 5 Block.' },
  { id: 'deep-current', name: 'Deep Current', suit: 'tide', cost: 1, rarity: 'common', draw: 2, text: 'Draw 2 cards.' },
  { id: 'moonwell', name: 'Moonwell', suit: 'tide', cost: 1, rarity: 'uncommon', heal: 7, exhaust: true, text: 'Heal 7. Exhaust.' },
  { id: 'glacier-wall', name: 'Glacier Wall', suit: 'tide', cost: 2, rarity: 'uncommon', block: 16, text: 'Gain 16 Block.' },
  { id: 'surge-ledger', name: 'Surge Ledger', suit: 'tide', cost: 0, rarity: 'uncommon', energy: 1, draw: 1, exhaust: true, text: '+1 Energy. Draw 1. Exhaust.' },
  { id: 'mirror-tide', name: 'Mirror Tide', suit: 'tide', cost: 1, rarity: 'uncommon', block: 7, weak: 1, text: 'Gain 7 Block. 1 Weak.' },
  { id: 'tidal-crown', name: 'Tidal Crown', suit: 'tide', cost: 2, rarity: 'rare', block: 12, draw: 2, text: 'Gain 12 Block. Draw 2.' },
  { id: 'second-wind', name: 'Second Wind', suit: 'tide', cost: 1, rarity: 'rare', energy: 2, exhaust: true, text: 'Gain 2 Energy. Exhaust.' },
  { id: 'pearl-trader', name: 'Pearl Trader', suit: 'tide', cost: 1, rarity: 'common', block: 8, gold: 12, text: 'Gain 8 Block. Gain 12 gold.' },
  { id: 'still-water', name: 'Still Water', suit: 'tide', cost: 1, rarity: 'uncommon', block: 9, heal: 3, text: 'Gain 9 Block. Heal 3.' },
  // ---- Thorn: poison, weak, vulnerable and scaling ----
  { id: 'thorn-sting', name: 'Thorn Sting', suit: 'thorn', cost: 1, rarity: 'starter', dmg: 5, poison: 2, text: 'Deal 5. Apply 2 Poison.' },
  { id: 'briar-snare', name: 'Briar Snare', suit: 'thorn', cost: 1, rarity: 'common', weak: 2, block: 7, text: 'Apply 2 Weak. Gain 7 Block.' },
  { id: 'venom-quill', name: 'Venom Quill', suit: 'thorn', cost: 0, rarity: 'common', poison: 4, draw: 1, exhaust: true, text: 'Apply 4 Poison. Draw 1. Exhaust.' },
  { id: 'expose-root', name: 'Expose Root', suit: 'thorn', cost: 1, rarity: 'common', vuln: 2, dmg: 7, text: 'Deal 7. Apply 2 Vulnerable.' },
  { id: 'nightshade', name: 'Nightshade', suit: 'thorn', cost: 2, rarity: 'uncommon', poison: 7, text: 'Apply 7 Poison.' },
  { id: 'thorn-armor', name: 'Thorn Armor', suit: 'thorn', cost: 1, rarity: 'uncommon', block: 8, poison: 2, text: 'Gain 8 Block. 2 Poison.' },
  { id: 'sap-drain', name: 'Sap Drain', suit: 'thorn', cost: 1, rarity: 'uncommon', dmg: 6, heal: 4, text: 'Deal 6. Heal 4.' },
  { id: 'bramble-storm', name: 'Bramble Storm', suit: 'thorn', cost: 2, rarity: 'uncommon', dmg: 5, hits: 3, text: 'Deal 5 damage 3 times.' },
  { id: 'queen-of-thorns', name: 'Queen of Thorns', suit: 'thorn', cost: 3, rarity: 'rare', dmg: 12, poison: 6, weak: 2, text: 'Deal 12. 6 Poison. 2 Weak.' },
  { id: 'rot-ledger', name: 'Rot Ledger', suit: 'thorn', cost: 1, rarity: 'rare', poison: 4, draw: 1, gold: 6, text: '4 Poison. Draw 1. +6 gold.' },
  { id: 'seed-bomb', name: 'Seed Bomb', suit: 'thorn', cost: 1, rarity: 'common', dmg: 8, exhaust: true, text: 'Deal 8 damage. Exhaust.' },
  { id: 'ancient-bark', name: 'Ancient Bark', suit: 'thorn', cost: 2, rarity: 'rare', block: 14, strength: 1, text: 'Gain 14 Block. +1 Strength.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = [
  'ember-strike', 'ember-strike', 'ember-strike', 'ember-strike',
  'tide-guard', 'tide-guard', 'tide-guard', 'tide-guard',
  'thorn-sting', 'thorn-sting', 'cinder-jab', 'ripple',
];
export const REWARD_POOL = CARDS.filter((c) => c.rarity !== 'starter').map((c) => c.id);

export const RELICS = [
  { id: 'brass-compass', name: 'Brass Compass', icon: '◎', text: 'Draw +1 card on turn 1.' },
  { id: 'ember-pendant', name: 'Ember Pendant', icon: '▲', text: 'Your Burn applies +1.' },
  { id: 'tide-charm', name: 'Tide Charm', icon: '●', text: 'Start each battle with 8 Block.' },
  { id: 'thorn-ring', name: 'Thorn Ring', icon: '◆', text: 'Attackers take 3 damage.' },
  { id: 'vault-key', name: 'Vault Key', icon: '⚿', text: 'Gain 25% more gold.' },
  { id: 'ledger-seal', name: 'Ledger Seal', icon: '▣', text: 'Heal 4 after each battle.' },
  { id: 'storm-battery', name: 'Storm Battery', icon: 'ϟ', text: '+1 Energy on turn 1.' },
  { id: 'crown-shard', name: 'Crown Shard', icon: '♛', text: '+10 max HP, heal 10.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// Upgraded copies get +numbers; the engine resolves a card instance through
// this so the catalogue itself stays immutable.
export function upgradedCard(base) {
  const c = { ...base, upgraded: true, name: `${base.name}+` };
  if (c.dmg) c.dmg += 3;
  if (c.block) c.block += 3;
  if (c.burn) c.burn += 1;
  if (c.poison) c.poison += 2;
  if (c.heal) c.heal += 3;
  if (c.draw) c.draw += 1;
  if (!base.dmg && !base.block && !base.burn && !base.poison && !base.heal && !base.draw) c.energy = (c.energy || 0) + 1;
  c.text = describeCard(c);
  return c;
}

export function describeCard(c) {
  const parts = [];
  if (c.dmg) parts.push(`Deal ${c.dmg}${c.hits > 1 ? ` ×${c.hits}` : ''}`);
  if (c.block) parts.push(`Gain ${c.block} Block`);
  if (c.burn) parts.push(`${c.burn} Burn`);
  if (c.poison) parts.push(`${c.poison} Poison`);
  if (c.weak) parts.push(`${c.weak} Weak`);
  if (c.vuln) parts.push(`${c.vuln} Vulnerable`);
  if (c.strength) parts.push(`+${c.strength} Strength`);
  if (c.draw) parts.push(`Draw ${c.draw}`);
  if (c.energy) parts.push(`+${c.energy} Energy`);
  if (c.heal) parts.push(`Heal ${c.heal}`);
  if (c.gold) parts.push(`+${c.gold} gold`);
  if (c.exhaust) parts.push('Exhaust');
  return parts.join('. ') + '.';
}
