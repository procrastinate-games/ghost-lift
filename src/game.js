'use strict';
const catalog = {
  en: {
    title: 'Ghost Lift', hotel: '★ The Midnight Hotel ★', time: 'Time', score: 'Score',
    desk: 'Inside the lift', instructions: 'One stop per tap. Guests board automatically. Each delivery earns 1 point.',
    down: '↓ Down', up: '↑ Up', dawn: 'Daybreak!', restart: 'New shift',
    floors: ['Basement', 'Lobby', 'Gallery', 'Lounge', 'Attic'],
    floorShort: ['Basement', 'Lobby', 'Gallery', 'Lounge', 'Attic'],
    mist: 'Wisp', fire: 'Ember', ice: 'Frost', empty: 'Empty seat', hotelLabel: 'Hotel floors',
    waiting: 'Waiting', aboard: 'In lift', destination: 'Going to', target: '◆ Drop-off', here: 'Lift here',
    ready: 'Wisp is in the lift → 2 Gallery. Go up to deliver your first guest.',
    fled: 'Ember and Frost fled onto this floor. They cannot share a ride. Come back and collect them separately.',
    delivered: 'Delivered: +{count}!', goal: 'A guest reached their destination: +1.',
    boarded: '{type} is aboard.', conflict: 'Ember + Frost clash! Both will flee at the next stop.',
    open: 'Doors open. Follow the destinations marked ◆.', result: 'Guests delivered this shift: {count}.',
    practice: 'Practice · clock paused', practiceHint: 'Wisp is inside the lift. Take them to 2 Gallery — tap ↑.',
    practiceDone: 'Delivered! +1 point', practiceResult: 'Wisp reached 2 Gallery. Ready for a fresh 90-second shift?',
    skip: 'Skip practice', start: 'Start shift · 90s', paused: 'Paused', fledTitle: 'They fled!',
    conflictTitle: '⚠ Incompatible guests', current: 'Current floor', point: '+1', soundOn: '♪ Sound on', soundOff: '♪ Sound off',
  },
  ru: {
    title: 'Лифт для призраков', hotel: '★ Отель «Полночь» ★', time: 'Время', score: 'Очки',
    desk: 'В кабине', instructions: 'Одно нажатие — один этаж. Гости садятся сами. За доставку — 1 очко.',
    down: '↓ Вниз', up: '↑ Вверх', dawn: 'Рассвет!', restart: 'Новая смена',
    floors: ['Подвал', 'Вестибюль', 'Галерея', 'Салон', 'Чердак'],
    floorShort: ['Подвал', 'Вест.', 'Галерея', 'Салон', 'Чердак'],
    mist: 'Дымка', fire: 'Огонёк', ice: 'Иней', empty: 'Свободно', hotelLabel: 'Этажи отеля',
    waiting: 'Ждёт', aboard: 'В кабине', destination: 'Едет на', target: '◆ Высадка', here: 'Лифт здесь',
    ready: 'Дымка в кабине → 2 Галерея. Поднимитесь на этаж, чтобы доставить первого гостя.',
    fled: 'Огонёк и Иней сбежали на этот этаж. Вместе им не ехать. Вернитесь и заберите их по одному.',
    delivered: 'Доставлено: +{count}!', goal: 'Гость добрался до цели: +1.',
    boarded: '{type} теперь в кабине.', conflict: 'Огонёк и Иней не ладят! На следующем этаже оба сбегут.',
    open: 'Двери открыты. Везите гостей к отметкам ◆.', result: 'Гостей доставлено за смену: {count}.',
    practice: 'Обучение · время не идёт', practiceHint: 'Дымка уже в кабине. Ей на 2-й этаж, в Галерею. Нажмите ↑.',
    practiceDone: 'Доставлено! +1 очко', practiceResult: 'Дымка добралась до Галереи на 2-м этаже. Начнём новую смену на 90 секунд?',
    skip: 'Пропустить', start: 'Начать смену · 90 с', paused: 'Пауза', fledTitle: 'Гости сбежали!',
    conflictTitle: '⚠ Вместе им не ехать', current: 'Сейчас этаж', point: '+1', soundOn: '♪ Звук вкл', soundOff: '♪ Звук выкл',
  },
};
let locale = 'en';
let notices = [];
try {
  const saved = localStorage.getItem('pg:ghost-lift:locale');
  if (Object.hasOwn(catalog, saved)) locale = saved;
} catch {}
const BUILD = __BUILD_METADATA__;
const TRAVEL_MS = 320;
const SHIFT_MS = 90000;
const CAPACITY = 2;
// Short, distinct procedural cues. No audio context exists before a player action.
const CUES = {
  move: [240, 200], stop: [330], board: [440, 550],
  deliver: [523, 659, 784], conflict: [185, 196, 185], flee: [294, 220, 147],
};
let muted = false;
try {muted = localStorage.getItem('pg:ghost-lift:muted') === 'true'} catch {}
let audioContext;
let masterGain;
let lastCue = null;
let playedCues = 0;
function sound(cue) {
  if (muted) return;
  try {
    if (!audioContext) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audioContext = new Audio();
      masterGain = audioContext.createGain();
      masterGain.gain.value = .12;
      masterGain.connect(audioContext.destination);
    }
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    lastCue = cue;
    playedCues++;
    CUES[cue].forEach((frequency, i) => {
      const oscillator = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      const start = audioContext.currentTime + i * .085;
      oscillator.type = cue === 'conflict' || cue === 'flee' ? 'triangle' : 'sine';
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(.7, start + .008);
      envelope.gain.exponentialRampToValueAtTime(.001, start + .12);
      oscillator.connect(envelope);
      envelope.connect(masterGain);
      oscillator.start(start);
      oscillator.stop(start + .13);
      oscillator.onended = () => {oscillator.disconnect(); envelope.disconnect()};
    });
  } catch {}
}

const $ = id => document.getElementById(id);
function t(key, params = {}) {
  return catalog[locale][key].replace(/\{(\w+)\}/g, (_, name) => name === 'type' ? catalog[locale][params[name]] : params[name]);
}
const names = () => catalog[locale].floors;
const types={mist:['mist','#b6e6d0',''],fire:['fire','#ffae7f','<path d="m11 9 3-8 3 8" fill="#ffcf72"/>'],ice:['ice','#a8ddff','<path d="m10 8-2-6 5 3 3-5 2 5 5-2-2 6" fill="#ceefff"/>']};

function ghost(type){const [,color,crest]=types[type];const name=t(type);return '<svg class="ghost" viewBox="0 0 32 34" role="img" aria-label="'+name+'"><path d="M3 30Q5 25 5 17C5 2 27 2 27 17Q27 25 30 30Q27 34 23 29Q19 35 15 29Q11 34 8 29Q5 33 3 30Z" fill="'+color+'" stroke="#292431" stroke-width="1.4"/>'+crest+'<ellipse cx="12" cy="17" rx="2" ry="3" fill="#282332"/><ellipse cx="21" cy="17" rx="2" ry="3" fill="#282332"/><path d="M15 22q2 2 4-1" stroke="#514253" fill="none"/></svg>'}
let s;
let travel;
const passenger = (type, dest) => ({type, dest});
function isPractice() {
  return s.mode === 'tutorial' || s.mode === 'tutorial-complete';
}
function hasConflict() {
  return s.riders.some(g => g.type === 'fire') && s.riders.some(g => g.type === 'ice');
}
function reset(practice = false) {
  clearTimeout(travel);
  s = {
    mode: practice ? 'tutorial' : 'ready', floor: 1, riders: [passenger('mist', 2)],
    queues: practice ? [[], [], [], [], []] : [[passenger('mist', 4)], [], [passenger('fire', 0)], [passenger('ice', 1)], []],
    score: 0, seconds: 90, deadline: 0, trips: 0, busy: false, fled: false, direction: 0,
  };
  notices = [['ready']];
  render();
}
function clock() {
  if (s.mode !== 'playing') return;
  s.seconds = Math.max(0, Math.ceil((s.deadline - Date.now()) / 1000));
  if (s.seconds === 0) {
    clearTimeout(travel);
    s.mode = 'ended';
    s.busy = false;
    $('end').showModal();
    render();
  } else {
    timer();
  }
}
function timer() {
  $('time').textContent = isPractice() ? t('paused') : Math.floor(s.seconds / 60) + ':' + String(s.seconds % 60).padStart(2, '0');
}
function destination(g, compact = false) {
  return '<span class="destination"><b>' + g.dest + '</b><span>' + (compact ? catalog[locale].floorShort[g.dest] : names()[g.dest]) + '</span></span>';
}
function passengerCard(g, waiting = false) {
  return '<div class="' + (waiting ? 'tag' : 'seat') + '" data-destination="' + g.dest + '">' +
    '<span class="guest-identity">' + ghost(g.type) + '<span>' + t(g.type) + '</span></span>' +
    '<small class="guest-state">' + t(waiting ? 'waiting' : 'aboard') + ' →</small>' + destination(g, waiting) + '</div>';
}
function renderHotel() {
  // Keep the moving cab node alive so its CSS transition survives a render.
  for (let f = 0; f < 5; f++) {
    const row = $('row' + f);
    const target = s.riders.some(g => g.dest === f);
    row.classList.toggle('target', target);
    row.classList.toggle('current', f === s.floor);
    $('floor-name' + f).textContent = names()[f];
    $('target' + f).textContent = target ? t('target') : '';
    $('q' + f).innerHTML = s.queues[f].map(g => passengerCard(g, true)).join('');
  }
  $('cab').innerHTML = s.riders.map(g => '<div class="cab-guest">' + ghost(g.type) + destination(g, true) + '</div>').join('') +
    (hasConflict() ? '<b class="cab-warning" aria-hidden="true">⚠</b>' : '');
  $('cab').classList.toggle('conflict', hasConflict());
  $('cab').style.top = ((4 - (s.floor + s.direction)) * 20 + .3) + '%';
}
function render() {
  document.documentElement.lang = locale;
  document.title = t('title');
  document.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  $('hotel').setAttribute('aria-label', t('hotelLabel'));
  $('current-language').textContent = locale === 'en' ? 'English' : 'Русский';
  document.querySelectorAll('[data-locale]').forEach(el => el.setAttribute('aria-pressed', el.dataset.locale === locale));
  $('floor').textContent = s.floor + ' · ' + names()[s.floor];
  $('score').textContent = s.score;
  $('sound').textContent = t(muted ? 'soundOff' : 'soundOn');
  $('sound').setAttribute('aria-pressed', String(!muted));
  $('result').textContent = t('result', {count: s.score});
  $('seats').innerHTML = s.riders.map(g => passengerCard(g)).join('') +
    Array.from({length: CAPACITY - s.riders.length}, () => '<div class="seat empty">' + t('empty') + '</div>').join('');
  $('notice').textContent = notices.map(([key, params]) => t(key, params)).join(' ');
  $('version').hidden = s.mode !== 'ready' && s.mode !== 'tutorial';
  $('version').textContent = 'v' + BUILD.version;
  $('training').hidden = !isPractice();
  $('training-title').textContent = t(s.mode === 'tutorial-complete' ? 'practiceDone' : 'practice');
  $('training-hint').textContent = t(s.mode === 'tutorial-complete' ? 'practiceResult' : 'practiceHint');
  $('start-shift').hidden = s.mode !== 'tutorial-complete';
  $('skip').hidden = s.mode !== 'tutorial';
  $('up').classList.toggle('guided', s.mode === 'tutorial');
  $('cab-status').hidden = !hasConflict() && !s.fled;
  $('cab-status').classList.toggle('fled', s.fled);
  $('cab-status-title').textContent = t(s.fled ? 'fledTitle' : 'conflictTitle');
  $('cab-status-text').textContent = t(s.fled ? 'fled' : 'conflict');
  for (const [id, bound] of [['up', 4], ['down', 0]]) {
    $(id).disabled = s.busy || s.mode === 'ended' || s.mode === 'tutorial-complete' || s.floor === bound || (s.mode === 'tutorial' && id === 'down');
  }
  timer();
  renderHotel();
}
function move(dir) {
  if (s.busy || s.mode === 'ended' || s.mode === 'tutorial-complete' || s.floor + dir < 0 || s.floor + dir > 4) return;
  if (s.mode === 'tutorial' && dir !== 1) return;
  if (s.mode === 'ready') {
    s.mode = 'playing';
    s.deadline = Date.now() + SHIFT_MS;
  }
  clock();
  if (s.mode === 'ended') return;
  s.busy = true;
  s.direction = dir;
  sound('move');
  render();
  $('cab').style.top = ((4 - (s.floor + dir)) * 20 + .3) + '%';
  travel = setTimeout(() => {
    clock();
    if (s.mode === 'ended') return;
    s.direction = 0;
    s.floor += dir;
    sound('stop');
    s.trips++;
    if (s.mode === 'tutorial') {
      s.score = 1;
      sound('deliver');
      s.riders = [];
      s.mode = 'tutorial-complete';
      notices = [['delivered', {count: 1}]];
    } else {
      arrival();
    }
    s.busy = false;
    render();
  }, TRAVEL_MS);
}
function arrival() {
  const queue = s.queues[s.floor];
  const messages = [];
  s.fled = hasConflict();
  if (s.fled) {
    s.riders.forEach((g, i) => {g.ready = s.trips + 1 + i * 2; queue.push(g)});
    s.riders = [];
    sound('flee');
    messages.push(['fled']);
  } else {
    const delivered = s.riders.filter(g => g.dest === s.floor);
    s.score += delivered.length;
    s.riders = s.riders.filter(g => g.dest !== s.floor);
    if (delivered.length) {sound('deliver'); messages.push(['delivered', {count: delivered.length}])}
  }
  for (let i = 0; i < queue.length && s.riders.length < CAPACITY;) {
    const g = queue[i];
    if ((g.ready || 0) > s.trips) {i++; continue}
    queue.splice(i, 1);
    if (g.dest === s.floor) {
      s.score++;
      sound('deliver');
      messages.push(['goal']);
    } else {
      s.riders.push(g);
      sound('board');
      messages.push(['boarded', {type: g.type}]);
    }
  }
  if (hasConflict()) {sound('conflict'); messages.push(['conflict'])}
  if (s.trips % 3 === 0) {
    const f = (s.trips * 3 + 2) % 5;
    if (s.queues[f].length < 2 && f !== s.floor) s.queues[f].push(passenger(['mist', 'ice', 'fire'][Math.floor(s.trips / 3) % 3], (f + 1 + (s.trips % 4)) % 5));
  }
  notices = messages.length ? messages : [['open']];
}
for (let f = 4; f >= 0; f--) {
  $('hotel').insertAdjacentHTML('beforeend', '<div class="row" id="row' + f + '"><div class="room"><div class="floor-heading"><strong><b class="floor-number">' + f + '</b> <span id="floor-name' + f + '"></span></strong><span class="target-label" id="target' + f + '"></span></div><div class="floorQ" id="q' + f + '"></div></div><div class="shaft"></div></div>');
}
$('hotel').insertAdjacentHTML('beforeend', '<div id="cab"></div>');
// Invisible layout copies reserve space for every alert in both languages.
// They use the same card styles, so wrapping, font size and viewport changes
// are measured by the browser without duplicating translated strings.
for (const messages of Object.values(catalog)) {
  for (const [title, text] of [['conflictTitle', 'conflict'], ['fledTitle', 'fled']]) {
    const reserve = document.createElement('div');
    reserve.className = 'cab-status cab-status-reserve';
    reserve.setAttribute('aria-hidden', 'true');
    const heading = document.createElement('strong');
    heading.textContent = messages[title];
    const body = document.createElement('span');
    body.textContent = messages[text];
    reserve.append(heading, body);
    $('cab-status-space').append(reserve);
  }
}

$('sound').onclick = () => {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : .12;
  try {localStorage.setItem('pg:ghost-lift:muted', String(muted))} catch {}
  render();
};
$('up').onclick = () => move(1);
$('down').onclick = () => move(-1);
$('skip').onclick = () => reset();
$('start-shift').onclick = () => reset();
$('restart').onclick = () => {$('end').close(); reset()};
$('end').addEventListener('cancel', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    if (!e.repeat) move(e.key === 'ArrowUp' ? 1 : -1);
  }
});
$('language').onclick = () => {
  const menu = $('languages');
  menu.hidden = !menu.hidden;
  $('language').setAttribute('aria-expanded', !menu.hidden);
};
document.querySelectorAll('[data-locale]').forEach(button => button.onclick = () => {
  locale = button.dataset.locale;
  try {localStorage.setItem('pg:ghost-lift:locale', locale)} catch {}
  render();
  $('languages').hidden = true;
  $('language').setAttribute('aria-expanded', 'false');
  $('language').focus();
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') {$('languages').hidden = true; $('language').setAttribute('aria-expanded', 'false')}
});
window.render_game_to_text = () => JSON.stringify({...s, audio: {muted, initialized: Boolean(audioContext), state: audioContext?.state || 'inactive', lastCue, playedCues}});
setInterval(clock, 100);
reset(true);
