// Emberledger opponents. Every foe shows its next three intent cards face-up
// (the opponent's hand on the table) so the player can read and counter them.
// Intent kinds: attack (dmg x hits), guard (block), buff (strength),
// hex (weak/vuln on the player), burn (burn on the player).
export const ENEMIES = [
  { id: 'ash-imp', name: 'Ash Imp', title: 'Cinder Thief', zone: 0, hp: 50, hue: '#ff8a4c', glyph: '♞',
    intents: [{ kind: 'attack', dmg: 9 }, { kind: 'attack', dmg: 12 }, { kind: 'guard', block: 9 }] },
  { id: 'ledger-rat', name: 'Ledger Rat', title: 'Coin Gnawer', zone: 0, hp: 58, hue: '#d9a441', glyph: '♟',
    intents: [{ kind: 'attack', dmg: 7, hits: 2 }, { kind: 'guard', block: 11 }, { kind: 'attack', dmg: 13 }] },
  { id: 'smoke-wraith', name: 'Smoke Wraith', title: 'Ashen Steps Elite', zone: 0, elite: true, hp: 86, hue: '#b48ce8', glyph: '♜',
    intents: [{ kind: 'hex', weak: 1 }, { kind: 'attack', dmg: 16 }, { kind: 'burn', burn: 3 }, { kind: 'attack', dmg: 10, hits: 2 }] },
  { id: 'tide-serpent', name: 'Tide Serpent', title: 'Vault Drowner', zone: 1, hp: 84, hue: '#39c2d7', glyph: '♝',
    intents: [{ kind: 'attack', dmg: 15 }, { kind: 'guard', block: 16 }, { kind: 'attack', dmg: 9, hits: 2 }] },
  { id: 'pearl-golem', name: 'Pearl Golem', title: 'Sunken Accountant', zone: 1, hp: 100, hue: '#e8dcc0', glyph: '♟',
    intents: [{ kind: 'guard', block: 18 }, { kind: 'attack', dmg: 19 }, { kind: 'buff', strength: 3 }] },
  { id: 'drowned-queen', name: 'Drowned Queen', title: 'Tidevault Elite', zone: 1, elite: true, hp: 122, hue: '#5d7fe8', glyph: '♛',
    intents: [{ kind: 'attack', dmg: 11, hits: 2 }, { kind: 'hex', vuln: 1 }, { kind: 'attack', dmg: 23 }, { kind: 'guard', block: 14 }] },
  { id: 'briar-knight', name: 'Briar Knight', title: 'Thorn Oathbound', zone: 2, hp: 112, hue: '#9be15d', glyph: '♞',
    intents: [{ kind: 'attack', dmg: 18 }, { kind: 'buff', strength: 3 }, { kind: 'attack', dmg: 10, hits: 3 }] },
  { id: 'rot-priest', name: 'Rot Priest', title: 'Keeper of Debts', zone: 2, hp: 104, hue: '#c8e64c', glyph: '♜',
    intents: [{ kind: 'burn', burn: 4 }, { kind: 'attack', dmg: 16 }, { kind: 'hex', weak: 2 }, { kind: 'guard', block: 16 }] },
  { id: 'thorn-crown', name: 'The Thorn Crown', title: 'Final Boss — Vault Sovereign', zone: 2, boss: true, hp: 185, hue: '#ff4c6e', glyph: '♚',
    intents: [{ kind: 'attack', dmg: 20 }, { kind: 'hex', vuln: 1, weak: 1 }, { kind: 'attack', dmg: 11, hits: 3 }, { kind: 'buff', strength: 3 }, { kind: 'attack', dmg: 28 }] },
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));
export const ZONES = [
  { name: 'Ashen Steps', sub: 'Zone I — ember' },
  { name: 'The Tidevault', sub: 'Zone II — tide' },
  { name: 'Thorn Crown', sub: 'Zone III — thorn' },
];

export function intentLabel(intent, strength = 0) {
  if (intent.kind === 'attack') return `Attack ${intent.dmg + strength}${intent.hits > 1 ? ` ×${intent.hits}` : ''}`;
  if (intent.kind === 'guard') return `Guard ${intent.block}`;
  if (intent.kind === 'buff') return `Strength +${intent.strength}`;
  if (intent.kind === 'burn') return `Burn ${intent.burn}`;
  const bits = [];
  if (intent.weak) bits.push(`${intent.weak} Weak`);
  if (intent.vuln) bits.push(`${intent.vuln} Vulnerable`);
  return `Hex: ${bits.join(', ')}`;
}
export function intentIcon(intent) {
  return { attack: '⚔', guard: '⛨', buff: '⬆', burn: '▲', hex: '◆' }[intent.kind] || '?';
}
