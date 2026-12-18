// Every screen of Cekih: Malam Hajatan. The view is a village terrace the
// night before the wedding: pandan tikar on the floor, a warm hanging bulb,
// janur kuning on the tent poles, kopi and pisang goreng within reach, and
// the score kept in chalk. No felt, no chips, no neon.
import { SUIT_BY_ID, rankLabel, cardName } from './cards.js';
import { openDiscards, TARGET_SCORE, MAX_ROUNDS, DIFFICULTIES } from './engine.js';
import { pullableWith, candidateMelds } from './melds.js';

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
  return `<div class="card back ${opts.size || ''}" ${data}${style} role="button" aria-label="Tumpukan kartu"><span class="batik"></span></div>`;
}

// Simple kampung avatar: peci or kopiah, koko shirt, warm skin tones.
export function avatarHTML(player, active) {
  const peci = player.name === 'Kang Asep' ? '#263238' : '#212121';
  const skin = { Kamu: '#c68642', 'Pak RT': '#a0662c', 'Bang Udin': '#8d5524', 'Kang Asep': '#e0ac69' }[player.name];
  return `<div class="avatar ${active ? 'active' : ''}" title="${player.name} — ${player.role}">
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="30" fill="#f7e3b0"/>
      <path d="M8 64 Q10 44 32 44 Q54 44 56 64 Z" fill="${player.hue}"/>
      <path d="M26 45 L32 54 L38 45 L34 44 L32 48 L30 44 Z" fill="#fff8e1"/>
      <circle cx="32" cy="30" r="13" fill="${skin}"/>
      <path d="M19 26 Q20 12 32 12 Q44 12 45 26 L19 26Z" fill="${peci}"/>
      <rect x="19" y="24" width="26" height="4" rx="2" fill="${peci}"/>
      <circle cx="27" cy="31" r="1.8" fill="#263238"/><circle cx="37" cy="31" r="1.8" fill="#263238"/>
      <path d="M27 38 Q32 41 37 38" stroke="#5d4037" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${player.name === 'Pak RT' ? '<path d="M24 42 Q32 46 40 42 L39 47 Q32 50 25 47Z" fill="#eceff1"/>' : ''}
    </svg></div>`;
}

function meldsHTML(player) {
  if (!player.melds.length) return '<div class="melds empty">belum turun</div>';
  return `<div class="melds">${player.melds.map((meld) =>
    `<span class="meld">${meld.map((c) => cardHTML(c, { size: 'mini' })).join('')}</span>`).join('')}</div>`;
}

function seatHTML(state, idx, pos) {
  const p = state.players[idx];
  const active = state.turn === idx && (state.phase === 'draw' || state.phase === 'meld');
  const backs = idx === 0 ? '' : `<div class="backs">${p.hand.map((_, i) =>
    cardBackHTML({ size: 'mini', style: `transform:rotate(${(i - p.hand.length / 2) * 7}deg)` })).join('')}</div>`;
  return `<section class="seat ${pos} ${active ? 'turn' : ''}" aria-label="${p.name}">
    ${avatarHTML(p, active)}
    <div class="nameplate"><b>${p.name}</b><span>${p.score} poin · ${p.hand.length} kartu</span></div>
    ${backs}${meldsHTML(p)}
    ${active ? '<div class="turn-flag">giliran</div>' : ''}
  </section>`;
}

function scoreboardHTML(state) {
  const rows = [...state.players].map((p, i) => ({ p, i }))
    .sort((a, b) => b.p.score - a.p.score)
    .map(({ p }) => `<tr><td>${p.name}</td><td>${p.score}</td><td>${'★'.repeat(p.tutupCount)}</td></tr>`).join('');
  return `<aside class="chalkboard" aria-label="Papan skor">
    <h3>Skor Begadang</h3><table>${rows}</table>
    <p>Ronde ${Math.max(state.round, 1)}/${MAX_ROUNDS} · target ${TARGET_SCORE}</p></aside>`;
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
      <label>${myDraw ? 'ambil' : 'tumpukan'}</label></div>
    <div class="discards"><div class="discard-row">${discards || '<span class="no-discard">buangan kosong</span>'}</div>
      <label>3 buangan terbuka${myDraw ? ' · yang menyala bisa ditarik' : ''}</label></div>
  </div>`;
}

function handHTML(state, ui) {
  const me = state.players[0];
  const hand = ui.sorted ? [...me.hand].sort((a, b) =>
    (a.suit < b.suit ? -1 : a.suit > b.suit ? 1 : a.rank - b.rank)) : me.hand;
  const meldable = new Set(candidateMelds(me.hand).flat().map((c) => c.id));
  const n = hand.length;
  return `<div class="hand" aria-label="Kartu Kamu">${hand.map((card, i) =>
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
    ? ' Awas: joker di tangan sisa = −100 kalau ronde beres!' : '';
  const hint = (ui.message || (state.phase === 'matchEnd'
    ? 'Match beres. Kopi ditambah, pisang goreng dibagi.'
    : state.phase === 'roundEnd' ? 'Ronde beres — lihat papan kapur.'
    : state.phase === 'draw' && myTurn
    ? 'Giliranmu: ambil tumpukan atau tarik buangan yang menyala.'
    : state.phase === 'meld' && myTurn
      ? 'Pilih 3+ kartu buat turun, atau 1 kartu buat dibuang.'
      : `${state.players[state.turn].name} lagi mikir…`)) + jokerWarn;
  return `<div class="controls">
    <p class="hint" role="status">${hint}</p>
    <div class="buttons">
      <button data-action="meld" ${canMeld ? '' : 'disabled'}>Turunkan Meld</button>
      <button data-action="discard" ${canDiscard ? '' : 'disabled'}>Buang Kartu</button>
      <button data-action="sort">Urut Kartu</button>
      <button data-action="mute">${ui.muted ? 'Suara: Mati' : 'Suara: Hidup'}</button>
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
    ? `<div class="tutup-banner">TUTUP! ${state.players[state.lastEvent.player].name} +${state.lastEvent.bonus}</div>` : '';
  return `${sceneBackdrop()}
  <main class="stage">
    ${scoreboardHTML(state)}
    <div class="tikar">
      ${seatHTML(state, 1, 'top')}${seatHTML(state, 2, 'left')}${seatHTML(state, 3, 'right')}
      ${centreHTML(state, ui)}
      <div class="log">${state.log.slice(0, 3).map((l) => `<p>${l}</p>`).join('')}</div>
    </div>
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
      <td>${rank + 1}. ${p.name}</td><td>${p.roundScore >= 0 ? '+' : ''}${p.roundScore}</td>
      <td><b>${p.score}</b></td><td>${'★'.repeat(p.tutupCount) || '—'}</td></tr>`).join('');
  return `<table class="scoretable"><tr><th>Pemain</th><th>Ronde</th><th>Total</th><th>Tutup</th></tr>${rows}</table>`;
}

function roundEndHTML(state) {
  const who = state.roundWinner === null ? 'Tumpukan habis, ronde selesai.'
    : `${state.players[state.roundWinner].name} tutup ronde ini!`;
  return `<div class="overlay"><section class="panel chalk">
    <h2>Ronde ${state.round} Beres</h2><p>${who}</p>${scoreTable(state)}
    <button data-action="next-round" class="primary">Lanjut Ronde ${state.round + 1}</button>
  </section></div>`;
}

function matchEndHTML(state) {
  const won = state.winner === 0;
  return `<div class="overlay"><section class="panel chalk ${won ? 'win' : 'lose'}">
    <div class="end-avatars">${state.players.map((p, i) => avatarHTML(p, i === state.winner)).join('')}</div>
    <h2>${won ? 'Kamu Juara Begadang!' : `${state.players[state.winner].name} Juara Begadang`}</h2>
    <p>${won ? 'Pisang goreng terakhir jadi milikmu. Hajatan besok tinggal bangun pagi.'
      : 'Kopi sudah dingin, tapi besok masih ada hajatan. Balas di match berikutnya.'}</p>
    ${scoreTable(state)}
    <button data-action="rematch" class="primary">Main Lagi</button>
    <button data-action="title">Ganti Seed / Level</button>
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
      <p class="sign-top">H-1 HAJATAN · BEGADANG DI TERAS</p>
      <h1>CEKIH</h1><h2>Malam Hajatan</h2>
      <p class="sign-sub">Remi kampung 4 orang, 7 kartu, lesehan di tikar pandan.
      Susun seri &amp; kembar, tarik buangan lawan, tutup duluan.<br>
      <i>Indonesian village rummy: build runs &amp; sets, pull discards, close first.</i></p>
    </section>
    <section class="tutorial">
      <article><div class="ex">${example(['hati-5', 'hati-6', 'hati-7'])}</div>
        <b>Seri murni (pure run)</b><span>Jadian pertama wajib seri tanpa joker (atau kembar As).</span></article>
      <article><div class="ex">${example(['sekop-9', 'hati-9', 'wajik-9'])}</div>
        <b>Kembar (set)</b><span>3–4 kartu senilai. Joker liar sesudah jadian pertama.</span></article>
      <article><div class="ex">${example(['keriting-12', 'keriting-13', 'wajik-1'])}</div>
        <b>Tutup! (close)</b><span>Buang kartu terakhir: bonus 10× nilainya. Joker tutup = +500, joker sisa −100.</span></article>
    </section>
    <section class="title-controls panel">
      <div class="diff-row">${Object.entries(DIFFICULTIES).map(([id, d]) =>
        `<button data-action="difficulty" data-diff="${id}" class="${ui.difficulty === id ? 'chosen' : ''}">
          <b>${d.label}</b><span>${d.blurb}</span></button>`).join('')}</div>
      <label class="seed-label">Seed malam ini
        <input id="seed-input" value="${ui.seed}" maxlength="24" aria-label="Seed"></label>
      <button data-action="start" class="primary big">Mulai Begadang</button>
      <p class="title-note">Kamu lawan Pak RT, Bang Udin &amp; Kang Asep · balapan ${TARGET_SCORE} poin / ${MAX_ROUNDS} ronde · offline</p>
    </section>
  </main>`;
}
