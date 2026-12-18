// Every screen of Cekih: Indonesian Village Rummy. The view is a village
// terrace the night before the wedding: pandan tikar on the floor, a warm
// hanging bulb, janur kuning on the tent poles, kopi and pisang goreng
// within reach, and the score kept in chalk. No felt, no chips, no neon.
// v4: the depth is readable on the table itself — big meld trays per
// player on the tikar, a race-to-close panel with round/target/melds/
// bonus/pull opportunity in big numbers, English-first labels with the
// kampung words kept as flavour.
import { SUIT_BY_ID, rankLabel, cardName } from './cards.js';
import { openDiscards, TARGET_SCORE, MAX_ROUNDS, DIFFICULTIES, scorePreview, closePreview } from './engine.js';
import { pullableWith, candidateMelds, classifyMeld } from './melds.js';

const PIPS = {
  2: [[1, 0], [1, 4]], 3: [[1, 0], [1, 2], [1, 4]],
  4: [[0, 0], [2, 0], [0, 4], [2, 4]],
  5: [[0, 0], [2, 0], [1, 2], [0, 4], [2, 4]],
  6: [[0, 0], [2, 0], [0, 2], [2, 2], [0, 4], [2, 4]],
  7: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2], [0, 4], [2, 4]],
  8: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2], [1, 3], [0, 4], [2, 4]],
  9: [[0, 0], [2, 0], [0, 1.5], [2, 1.5], [1, 2], [0, 3.5], [2, 3.5], [0, 4], [2, 4]],
  10: [[0, 0], [2, 0], [1, 0.8], [0, 1.5], [2, 1.5], [0, 3.5], [2, 3.5], [1, 4.2], [0, 5], [2, 5]],
};

export function cardHTML(card, opts = {}) {
  const cls = ['card', opts.size || '', opts.selected ? 'selected' : '',
    opts.glow ? 'glow' : '', opts.dim ? 'dim' : ''].join(' ');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const data = opts.action ? ` data-action="${opts.action}" data-card="${card.id}"` : '';
  if (card.joker) {
    return `<div class="${cls} joker" ${data}${style} role="button" aria-label="Joker">
      <span class="corner tl">★<small>JOKER</small></span>
      <span class="joker-face">☺<em>★ ★ ★</em></span>
      <span class="corner br">★<small>JOKER</small></span></div>`;
  }
  const suit = SUIT_BY_ID[card.suit];
  const label = rankLabel(card.rank);
  let centre = '';
  if (card.rank === 1) centre = `<span class="ace">${suit.glyph}</span>`;
  else if (card.rank >= 11) {
    const crown = card.rank === 13 ? '♛' : card.rank === 12 ? '♕' : '♞';
    centre = `<span class="face"><i>${crown}</i><b>${label}</b><em>${suit.glyph}</em></span>`;
  } else {
    centre = `<span class="pips">${(PIPS[card.rank] || []).map(([x, y]) =>
      `<i style="left:${18 + x * 32}%;top:${8 + y * 17}%">${suit.glyph}</i>`).join('')}</span>`;
  }
  return `<div class="${cls}" ${data}${style} role="button"
    aria-label="${cardName(card)}" >
    <span class="corner tl" style="color:${suit.color}">${label}<small>${suit.glyph}</small></span>
    <span class="centre" style="color:${suit.color}">${centre}</span>
    <span class="corner br" style="color:${suit.color}">${label}<small>${suit.glyph}</small></span></div>`;
}

export function cardBackHTML(opts = {}) {
  const style = opts.style ? ` style="${opts.style}"` : '';
  const data = opts.action ? ` data-action="${opts.action}"` : '';
  return `<div class="card back ${opts.size || ''}" ${data}${style} role="button" aria-label="Deck pile"><span class="batik"></span></div>`;
}

// Painterly kampung portraits (local assets, generated for this game):
// Pak RT peci+glasses+batik, Bang Udin cap+sarong, Kang Asep kopiah+moustache,
// Kamu in a teal koko shirt — all under the same warm hanging bulb.
const PORTRAITS = {
  Kamu: 'assets/kamu.jpg',
  'Pak RT': 'assets/pak-rt.jpg',
  'Bang Udin': 'assets/bang-udin.jpg',
  'Kang Asep': 'assets/kang-asep.jpg',
};

// English-first display name; the kampung name stays as flavour.
function displayName(player) {
  return player.name === 'Kamu' ? 'You · Kamu' : player.name;
}
function shortName(player) {
  return player.name === 'Kamu' ? 'You' : player.name;
}

export function avatarHTML(player, active) {
  return `<div class="avatar ${active ? 'active' : ''}" title="${displayName(player)} — ${player.role}">
    <img src="${PORTRAITS[player.name]}" alt="${player.name}" width="320" height="320"></div>`;
}

// One meld tray per player, laid on the tikar in front of their seat.
// Tray cards are 58x81 (v3 mini was 40x56) so a laid run/set reads at a
// glance; an empty tray still shows its two dashed meld slots, because
// two melds + one closing card is the shape of the whole game.
function trayHTML(state, idx, pos) {
  const p = state.players[idx];
  const active = state.turn === idx && (state.phase === 'draw' || state.phase === 'meld');
  const melds = p.melds.map((meld) =>
    `<span class="meld">${meld.map((c) => cardHTML(c, { size: 'tray' })).join('')}</span>`).join('');
  const slots = p.melds.length >= 2 ? ''
    : Array.from({ length: 2 - p.melds.length }, () =>
      '<span class="meld-slot" aria-hidden="true"></span>').join('');
  const note = p.melds.length ? '' : '<span class="tray-note">no meld yet</span>';
  return `<section class="tray tray-${pos} ${active ? 'turn' : ''}"
    aria-label="${shortName(p)} melds ${p.melds.length} of 2">
    <header><b>${shortName(p).toUpperCase()}</b><span>MELDS ${p.melds.length}/2</span></header>
    <div class="tray-melds">${melds}${slots}${note}</div>
  </section>`;
}

function seatHTML(state, idx, pos) {
  const p = state.players[idx];
  const active = state.turn === idx && (state.phase === 'draw' || state.phase === 'meld');
  const backs = idx === 0 ? '' : `<div class="backs">${p.hand.map((_, i) =>
    cardBackHTML({ size: 'mini', style: `transform:rotate(${(i - p.hand.length / 2) * 7}deg)` })).join('')}</div>`;
  return `<section class="seat ${pos} ${active ? 'turn' : ''}" aria-label="${p.name}">
    ${avatarHTML(p, active)}
    <div class="nameplate"><b>${displayName(p)}</b><span>${p.score} pts · ${p.hand.length} cards</span></div>
    ${backs}
    ${active ? `<div class="turn-flag">${idx === 0 ? 'YOUR TURN' : 'turn'}</div>` : ''}
  </section>`;
}

function scoreboardHTML(state) {
  const rows = [...state.players].map((p, i) => ({ p, i }))
    .sort((a, b) => b.p.score - a.p.score)
    .map(({ p }) => `<tr><td>${shortName(p)}</td><td>${p.score}</td><td>${'★'.repeat(p.tutupCount)}</td></tr>`).join('');
  return `<aside class="chalkboard" aria-label="Scoreboard">
    <h3>Score · Skor</h3><table>${rows}</table>
    <p>Round ${Math.max(state.round, 1)}/${MAX_ROUNDS} · first to ${TARGET_SCORE}</p></aside>`;
}

// What meld a pullable discard would make with the hand, in plain words:
// "set of 9s", "run 5–7♥". Null when the discard cannot be pulled.
function describePull(hand, card, opened) {
  if (!pullableWith(hand, card, opened)) return null;
  const meld = candidateMelds([...hand, card])
    .find((m) => m.some((c) => c.id === card.id));
  if (!meld) return 'instant meld';
  const kind = classifyMeld(meld);
  if (!kind) return 'instant meld';
  if (kind.type === 'kembar') return `set of ${rankLabel(kind.rank)}s`;
  return `run ${rankLabel(kind.low)}–${rankLabel(kind.high)}${SUIT_BY_ID[kind.suit].glyph}`;
}

// The race-to-close panel, chalk on a wooden papan at the tikar corner:
// round, target and leader gap, your melds toward the close, the tutup
// bonus being chased, and the live pull opportunity — big numbers, short
// words, no text strip.
function depthPanelHTML(state, ui) {
  const me = state.players[0];
  const leader = Math.max(...state.players.map((p) => p.score));
  const toGo = Math.max(TARGET_SCORE - leader, 0);
  const pips = '●'.repeat(Math.min(me.melds.length, 2)) +
    '○'.repeat(Math.max(2 - me.melds.length, 0));
  const myDraw = state.turn === 0 && state.phase === 'draw' && !ui.busy;
  let pull = null;
  if (myDraw) {
    for (const card of openDiscards(state)) {
      const what = describePull(me.hand, card, me.opened);
      if (what) { pull = { card, what }; break; }
    }
  }
  const pullLine = pull
    ? `<p class="pull-line live">▶ PULL ${cardName(pull.card)} → ${pull.what.toUpperCase()}</p>`
    : '<p class="pull-line">Pull a glowing discard = instant meld</p>';
  // v5: the exact close maths, live on the table — meld points, deadwood
  // penalty and net, or the winning tutup card and its exact total.
  const close = closePreview(state, 0);
  const preview = scorePreview(state, 0);
  const previewLine = close
    ? `<p class="pull-line live">▶ CLOSE WITH ${cardName(close.card)} = +${close.total} PTS</p>`
    : `<p class="preview-line">SCORE PREVIEW · melds +${preview.meldPoints} · deadwood −${preview.deadwood} · <b>net ${preview.net >= 0 ? '+' : ''}${preview.net}</b></p>`;
  return `<aside class="depth-panel" aria-label="Race to close">
    <h3>Race to Close <span>★ tutup · ${toGo} pts to go</span></h3>
    <div class="depth-grid">
      <div><b>${Math.max(state.round, 1)}/${MAX_ROUNDS}</b><span>ROUND</span></div>
      <div><b>${leader}/${TARGET_SCORE}</b><span>LEADER / TARGET</span></div>
      <div><b>${pips} ${me.melds.length}/2</b><span>YOUR MELDS → CLOSE</span></div>
      <div><b>×10</b><span>CLOSE BONUS · JOKER +500</span></div>
    </div>${previewLine}${close && !pull ? '' : pullLine}</aside>`;
}

function centreHTML(state, ui) {
  const open = openDiscards(state);
  const me = state.players[0];
  const myDraw = state.turn === 0 && state.phase === 'draw' && !ui.busy;
  const discards = [...open].reverse().map((card, i) => {
    const depth = open.length - 1 - i; // top of pile renders last, fully visible
    const canPull = myDraw && pullableWith(me.hand, card, me.opened);
    return cardHTML(card, { size: 'mid', glow: !!canPull,
      action: canPull ? 'pull' : '', style: `transform:rotate(${(i - 1) * 6}deg) translateY(${(2 - i) * 4}px);z-index:${i + 1}` })
      .replace('data-card=', `data-depth="${depth}" data-card=`);
  }).join('');
  return `<div class="table-centre">
    <div class="kopi" aria-hidden="true"><span class="glass"></span><span class="glass teh"></span>
      <span class="plate"><i></i><i></i><i></i></span></div>
    <div class="deckpile">${cardBackHTML({ size: 'mid', action: myDraw ? 'draw' : '' })}
      <span class="deck-count">${state.deck.length}</span>
      <label>${myDraw ? 'DRAW' : 'deck'}</label></div>
    <div class="discards"><div class="discard-row">${discards || '<span class="no-discard">no discards yet</span>'}</div>
      <label>${myDraw ? '3 OPEN · glowing = pull' : '3 OPEN DISCARDS'}</label></div>
  </div>`;
}

function handHTML(state, ui) {
  const me = state.players[0];
  const hand = ui.sorted ? [...me.hand].sort((a, b) =>
    (a.suit < b.suit ? -1 : a.suit > b.suit ? 1 : a.rank - b.rank)) : me.hand;
  const meldable = new Set(candidateMelds(me.hand).flat().map((c) => c.id));
  const n = hand.length;
  return `<div class="hand" aria-label="Your hand">${hand.map((card, i) =>
    cardHTML(card, { size: 'big', selected: ui.selected.has(card.id),
      glow: state.phase === 'meld' && state.turn === 0 && meldable.has(card.id),
      action: 'card',
      style: `transform:rotate(${(i - (n - 1) / 2) * 3.2}deg) translateY(${Math.abs(i - (n - 1) / 2) * 4}px);z-index:${i}` })
  ).join('')}</div>`;
}

function controlsHTML(state, ui) {
  const me = state.players[0];
  const myTurn = state.turn === 0 && !ui.busy;
  const canMeld = myTurn && state.phase === 'meld' && ui.selected.size >= 3;
  const canDiscard = myTurn && state.phase === 'meld' && ui.selected.size === 1;
  const jokerWarn = myTurn && me.hand.some((c) => c.joker) && state.deck.length <= 10
    ? ' Careful: a joker left in hand is −100 when the round ends!' : '';
  const hint = (ui.message || (state.phase === 'matchEnd'
    ? 'Match done. More kopi, pisang goreng all round.'
    : state.phase === 'roundEnd' ? 'Round done — check the chalkboard.'
    : state.phase === 'draw' && myTurn
    ? 'Your turn: draw from the deck, or pull a glowing discard into a meld.'
    : state.phase === 'meld' && myTurn
      ? 'Pick 3+ cards to lay a meld, or 1 card to discard.'
      : `${state.players[state.turn].name} is thinking…`)) + jokerWarn;
  return `<div class="controls">
    <p class="hint" role="status">${hint}</p>
    <div class="buttons">
      <button data-action="meld" ${canMeld ? '' : 'disabled'}>Lay Meld</button>
      <button data-action="discard" ${canDiscard ? '' : 'disabled'}>Discard</button>
      <button data-action="sort">Sort</button>
      <button data-action="mute">${ui.muted ? 'Sound: Off' : 'Sound: On'}</button>
      <span class="seedtag">seed ${state.seed} · ${DIFFICULTIES[state.difficulty].label}</span>
    </div></div>`;
}

export function sceneBackdrop() {
  const bulbs = Array.from({ length: 13 }, (_, i) =>
    `<i style="left:${4 + i * 7.6}%;top:${26 + Math.sin(i * 1.15) * 12}px"></i>`).join('');
  const janur = Array.from({ length: 7 }, (_, i) =>
    `<i style="left:${3 + i * 15.5}%;transform:rotate(${-14 + i * 5}deg)"></i>`).join('');
  return `<div class="backdrop" aria-hidden="true">
    <div class="moon"></div><div class="houses"></div><div class="banana left"></div>
    <div class="banana right"></div><div class="fence"></div>
    <div class="tent"></div><div class="janur">${janur}</div>
    <div class="stringlights">${bulbs}</div><div class="hangbulb"></div>
    <div class="chairs"></div></div>`;
}

export function gameHTML(state, ui) {
  const banner = state.lastEvent?.type === 'tutup' && (state.phase === 'roundEnd' || state.phase === 'matchEnd')
    ? `<div class="tutup-banner">CLOSE! tutup — ${shortName(state.players[state.lastEvent.player])} +${state.lastEvent.bonus}</div>` : '';
  return `${sceneBackdrop()}
  <main class="stage">
    ${scoreboardHTML(state)}
    <div class="tikar">
      ${trayHTML(state, 1, 'top')}${trayHTML(state, 2, 'left')}
      ${trayHTML(state, 3, 'right')}${trayHTML(state, 0, 'bottom')}
      ${centreHTML(state, ui)}
      ${depthPanelHTML(state, ui)}
      <div class="log">${state.log.slice(0, 3).map((l) => `<p>${l}</p>`).join('')}</div>
    </div>
    ${seatHTML(state, 1, 'top')}${seatHTML(state, 2, 'left')}${seatHTML(state, 3, 'right')}
    ${seatHTML(state, 0, 'bottom')}
    ${handHTML(state, ui)}
    ${controlsHTML(state, ui)}
    ${banner}
    ${state.phase === 'roundEnd' ? roundEndHTML(state) : ''}
    ${state.phase === 'matchEnd' ? matchEndHTML(state) : ''}
  </main>`;
}

function scoreTable(state) {
  const rows = [...state.players].map((p, i) => ({ p, i }))
    .sort((a, b) => b.p.score - a.p.score)
    .map(({ p, i }, rank) => `<tr class="${i === 0 ? 'me' : ''}">
      <td>${rank + 1}. ${shortName(p)}</td><td>${p.roundScore >= 0 ? '+' : ''}${p.roundScore}</td>
      <td><b>${p.score}</b></td><td>${'★'.repeat(p.tutupCount) || '—'}</td></tr>`).join('');
  return `<table class="scoretable"><tr><th>Player</th><th>Round</th><th>Total</th><th>Closes ★</th></tr>${rows}</table>`;
}

function roundEndHTML(state) {
  const who = state.roundWinner === null ? 'Deck ran out — round over.'
    : `${shortName(state.players[state.roundWinner])} closed the round! (tutup)`;
  return `<div class="overlay"><section class="panel chalk">
    <h2>Round ${state.round} Done</h2><p>${who}</p>${scoreTable(state)}
    <button data-action="next-round" class="primary">Next Round ${state.round + 1}</button>
  </section></div>`;
}

function matchEndHTML(state) {
  const won = state.winner === 0;
  return `<div class="overlay"><section class="panel chalk ${won ? 'win' : 'lose'}">
    <div class="end-avatars">${state.players.map((p, i) => avatarHTML(p, i === state.winner)).join('')}</div>
    <h2>${won ? 'You Win the Night! Juara Begadang' : `${state.players[state.winner].name} Wins the Night`}</h2>
    <p>${won ? 'The last pisang goreng is yours. Tomorrow: the wedding, bright and early.'
      : 'The kopi has gone cold, but tomorrow is the hajatan. Rematch tonight?'}</p>
    ${scoreTable(state)}
    <button data-action="rematch" class="primary">Play Again</button>
    <button data-action="title">Change Seed / Level</button>
  </section></div>`;
}

export function titleHTML(ui) {
  const example = (ids) => ids.map((id) => {
    const [suit, rank] = id.split('-');
    return cardHTML({ id, suit, rank: Number(rank), joker: false }, { size: 'mid' });
  }).join('');
  return `${sceneBackdrop()}
  <main class="stage title-stage">
    <section class="sign">
      <p class="sign-top">VILLAGE RUMMY · NIGHT BEFORE THE WEDDING</p>
      <h1>CEKIH</h1><h2>Indonesian Village Rummy</h2>
      <p class="sign-sub">Four neighbours, seven cards each, lesehan on the pandan tikar.
      Build runs &amp; sets, pull their discards, close first for ×10.<br>
      <i>Malam hajatan: susun seri &amp; kembar, tarik buangan, tutup duluan.</i></p>
    </section>
    <section class="tutorial">
      <article><div class="ex">${example(['hati-5', 'hati-6', 'hati-7'])}</div>
        <b>Pure run · seri murni</b><span>Your first meld must be a joker-free run (or a set of Aces).</span></article>
      <article><div class="ex">${example(['sekop-9', 'hati-9', 'wajik-9'])}</div>
        <b>Set · kembar</b><span>3–4 cards of one rank. Jokers are wild after you open.</span></article>
      <article><div class="ex">${example(['keriting-12', 'keriting-13', 'wajik-1'])}</div>
        <b>Close! · tutup</b><span>Discard your last card: bonus ×10 its value. Joker close +500, stranded joker −100. The panel previews your exact score — and your winning close — live.</span></article>
    </section>
    <section class="title-controls panel">
      <div class="diff-row">${Object.entries(DIFFICULTIES).map(([id, d]) =>
        `<button data-action="difficulty" data-diff="${id}" class="${ui.difficulty === id ? 'chosen' : ''}">
          <b>${d.label}</b><span>${d.blurb}</span></button>`).join('')}</div>
      <label class="seed-label">Tonight's seed
        <input id="seed-input" value="${ui.seed}" maxlength="24" aria-label="Seed"></label>
      <button data-action="start" class="primary big">Start the Night · Mulai</button>
      <p class="title-note">You vs Pak RT, Bang Udin &amp; Kang Asep · race to ${TARGET_SCORE} pts / ${MAX_ROUNDS} rounds · offline</p>
    </section>
  </main>`;
}
