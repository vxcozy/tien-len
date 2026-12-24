'use strict';
if (location.pathname.startsWith('/design/')) document.getElementById('play-live').hidden = false;
const phone = document.getElementById('phone');
const panel = document.getElementById('panel');
const picks = document.querySelectorAll('[data-view]');
const viewport = document.getElementById('viewport');
const ranks = ['4♠', '7♦', '9♣', 'K♥', '2♥'];
let hand, selected, spread, moves, role, ready, code, outcome;

function resetHand() {
  hand = [...ranks];
  selected = '';
  spread = false;
  moves = ['Lan played 7♠'];
  outcome = '';
}

function button(action, label, tone = '', disabled = false) {
  return '<button class="' + tone + '" data-action="' + action + '"' +
    (disabled ? ' disabled' : '') + '>' + label + '</button>';
}

function showPanel(title, body) {
  document.getElementById('panel-title').textContent = title;
  document.getElementById('panel-body').innerHTML = body;
  panel.showModal();
}

function home() {
  return '<div class="home"><img class="art" src="dealer-harbor.png" width="899" height="1750" alt="Tiến Lên · Vietnamese card game">' +
    button('solo', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4Q5 1 8 3L21 11Q23 12 21 14L8 22Q5 23 5 20Z"/></svg>Solo', 'mode gold') +
    button('multi', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M1 21a8 8 0 0 1 16 0ZM15 5a4 4 0 1 1 0 7q2-4 0-7M16 14q7 0 7 7h-4q0-4-3-7"/></svg>Multiplayer', 'mode teal') +
    button('rules', '<span aria-hidden="true">?</span>How to play', 'help') + '</div>';
}

function lobby() {
  return '<form id="join" class="sheet"><h2>Multiplayer</h2>' +
    '<label>Your name<input id="nickname" maxlength="20" autocomplete="off" placeholder="Guest"></label>' +
    '<button type="button" data-action="create" class="gold">Create Room</button>' +
    '<p>or try a sample room</p><label>Room code<input id="code" maxlength="6" required autocomplete="off" autocapitalize="characters" placeholder="6 letters or digits"></label>' +
    '<button class="teal" id="enter" disabled>Join Room</button>' +
    '<button type="button" class="free" data-action="home">Back to Home</button></form>';
}

let nickname;
function room() {
  const host = role === 'host';
  return '<div class="sheet"><p>Sample room code</p><h2>' + code + '</h2>' +
    '<ul class="list"><li><span id="you"></span><b>' + (host ? 'Host' : ready ? 'Ready' : 'Waiting') +
    '</b></li><li>Lan<b>' + (host ? 'Ready' : 'Host') + '</b></li><li>Minh<b>Ready</b></li><li>An<b>Ready</b></li></ul>' +
    (host ? button('start', 'Start Game', 'gold') : button('ready', ready ? 'Not Ready' : 'Ready Up', 'gold')) +
    (ready ? '<p>Waiting for the host. Use Table above to try a turn.</p>' : '') +
    button('multi', 'Leave Room', 'free') + '</div>';
}

function card(id, index) {
  const tag = index === undefined ? 'div' : 'button';
  const suit = id.slice(-1);
  const label = id.slice(0,-1) + ' of ' + ({'♥':'hearts','♠':'spades','♣':'clubs','♦':'diamonds'})[suit];
  const attrs = tag === 'button' ? ' data-card="' + id + '" aria-pressed="' + (selected === id) +
    '" style="--r:' + ((index - (hand.length - 1) / 2) * 6) + 'deg"' + (outcome ? ' disabled' : '') : '';
  return '<' + tag + ' aria-label="' + label + '" class="card ' + ('♥♦'.includes(suit) ? 'red' : '') +
    '"' + attrs + '>' + id.slice(0,-1) + '<em>' + suit + '</em></' + tag + '>';
}

function table() {
  const legal = ranks.indexOf(selected) > 0;
  const prompt = outcome || (!selected ? 'Beat 7♠ with one card, or pass.' : legal ? 'Single · ' + selected : 'Choose a higher card.');
  const shown = outcome && selected ? selected : '7♠';
  return '<div class="board"><div class="row">' +
    button('exit', role ? 'Exit' : 'Home') + '<strong>' + (outcome ? 'Turn complete' : 'Your turn') + '</strong>' +
    button('history', 'History') + '</div><div class="felt">' +
    ['Lan','Minh','An'].map((name,i) => '<div class="seat ' + ['','left','right'][i] + '"><b>' +
      name[0] + '</b><small>' + name + ' · ' + [4,6,5][i] + '</small></div>').join('') +
    '<div class="played">' + card(shown) + '<small>' + (shown === '7♠' ? 'Lan' : 'You') + '</small></div></div>' +
    '<div class="hand' + (spread ? ' fan' : '') + '">' + hand.map(card).join('') + '</div>' +
    '<p class="hint" role="status">' + prompt + '</p>' +
    (outcome ? button('retry','Try another move','gold') : '<div class="controls">' +
      button('view', spread ? 'Grid' : 'Fan') + button('sort','Sort') + button('pass','Pass') +
      button('play',selected ? 'Play 1' : 'Play','gold',!legal) + '</div>') + '</div>';
}

function results() {
  return '<div class="sheet"><p>Sample standings</p><h2>You Won!</h2><ol class="list">' +
    ['You','Lan','Minh','An'].map((n,i) => '<li><b>#' + (i+1) + '</b>' + n + '</li>').join('') +
    '</ol>' + button('solo','Play Again','gold') + button('home','Back to home','free') + '</div>';
}

function render(name, focus) {
  const active = name === 'room' ? 'lobby' : name;
  for (const p of picks) p.setAttribute('aria-pressed', String(p.dataset.view === active));
  phone.dataset.screen = name;
  phone.innerHTML = ({home, lobby, room, table, results})[name]();
  if (name === 'room') document.getElementById('you').textContent = nickname + ' (you)';
  if (focus) phone.querySelector(focus)?.focus({preventScroll:true});
  else phone.scrollTop = 0;
}

function go(name) {
  role = '';
  resetHand();
  render(name);
}
function enter(host) {
  code = host ? 'SAMPLE' : document.getElementById('code').value;
  if (!/^[A-Z0-9]{6}$/.test(code)) return;
  nickname = document.getElementById('nickname').value.trim() || 'Guest';
  ready = false;
  role = host ? 'host' : 'guest';
  render('room');
}

const actions = {
  home: () => go('home'), solo: () => go('table'), multi: () => go('lobby'),
  rules: () => showPanel('How to play',
    '<p>Empty your hand first. Include the 3♠ in the opening play if you hold it.</p>' +
    '<p>Beat the previous play with the same type and length. Straights need three or more consecutive ranks and cannot include a 2.</p>' +
    '<p>Ranks rise from 3 through ace, then 2. Suits break ties in order from ♠ to ♣ to ♦ to ♥.</p>' +
    '<p>Pass to sit out until the table clears. Four of a kind or three consecutive pairs beat a single 2. Four consecutive pairs beat a pair of 2s.</p>'),
  create: () => enter(true),
  ready: () => { ready = !ready; render('room','[data-action="ready"]'); },
  start: () => { resetHand(); render('table'); },
  retry: () => { resetHand(); render('table','[data-card]'); },
  exit: () => role ? showPanel('Leave room?', '<p>Leaving a live game forfeits your seat.</p><br>' + button('leave','Leave Room','teal')) : go('home'),
  leave: () => { panel.close(); go('lobby'); },
  view: () => { spread = !spread; render('table','[data-action="view"]'); },
  sort: () => { hand.reverse(); render('table','[data-action="sort"]'); },
  history: () => showPanel('Play history', moves.map(m => '<p>' + m + '</p>').join('')),
  play: () => {
    if (outcome || ranks.indexOf(selected) < 1) return;
    outcome = 'You beat 7♠ with ' + selected + '.';
    moves.unshift('You played ' + selected);
    hand = hand.filter(c => c !== selected);
    render('table','[data-action="retry"]');
  },
  pass: () => {
    selected = '';
    outcome = 'You passed. Sit out until the table clears.';
    moves.unshift('You passed');
    render('table','[data-action="retry"]');
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.view) go(b.dataset.view);
  if (b.dataset.card) {
    const id = b.dataset.card;
    selected = selected === id ? '' : id;
    render('table','[data-card="' + id + '"]');
  }
  if (b.dataset.action) actions[b.dataset.action]();
});
phone.addEventListener('input', e => {
  if (e.target.id !== 'code') return;
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  document.getElementById('enter').disabled = e.target.value.length !== 6;
});
phone.addEventListener('submit', e => {e.preventDefault(); enter(false);});
viewport.addEventListener('change', () => {phone.className = viewport.value;});
document.getElementById('reset').addEventListener('click', () => {
  viewport.value = 'fit';
  phone.className = '';
  go('home');
});
go('home');
