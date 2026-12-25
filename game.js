import { LANG } from './lang.js';
import { TiltController } from './gyro.js';
import { SoundEngine } from './audio.js';
import { GameRenderer } from './graphics.js';
import { ROUNDS } from './rounds.js';

let currentLang = localStorage.getItem('tbb_lang') || 'ru';
let fxEnabled = localStorage.getItem('tbb_fx') !== 'false';
let isPaused = false, sensorInitialized = false, activeRoundIndex = 0, isRecording = false, stopCurrentLoop = false;
let adminUnlocked = false;
let savedStars = JSON.parse(localStorage.getItem('tbb_stars') || '{}');
let customNames = JSON.parse(localStorage.getItem('tbb_names') || '{}');

const tilt = new TiltController(), sound = new SoundEngine();
const canvas = document.getElementById('game-canvas'), renderer = new GameRenderer(canvas);
const screens = { start: document.getElementById('start-screen'), game: document.getElementById('game-screen'), end: document.getElementById('end-screen') };
const overlay = { box: document.getElementById('round-overlay'), title: document.getElementById('overlay-title'), sub: document.getElementById('overlay-sub') };
const settingsModal = document.getElementById('settings-modal'), roundsModal = document.getElementById('rounds-modal'), adminModal = document.getElementById('admin-modal');
const transitionEl = document.getElementById('transition-screen');

function transitionTo(callback) {
  transitionEl.classList.add('active');
  setTimeout(() => {
    callback();
    setTimeout(() => transitionEl.classList.remove('active'), 450);
  }, 400);
}

function getRoundTitle(idx) {
  return customNames[idx] && customNames[idx].trim() ? customNames[idx] : ROUNDS[idx].title[currentLang];
}

function renderRoundsMenu() {
  const c = document.getElementById('rounds-list'); c.innerHTML = '';
  ROUNDS.forEach((r, idx) => {
    const st = savedStars[idx] || 0, card = document.createElement('button');
    card.className = 'round-card';
    card.innerHTML = `<div class="round-card-info"><span class="round-card-title">${getRoundTitle(idx)}</span><span class="round-card-meta">${r.bpm} BPM • ${r.startSpeed}x → ${r.endSpeed}x</span></div><div class="round-card-right"><span class="round-stars">${st > 0 ? '⭐'.repeat(st) : '☆☆☆'}</span><span class="play-badge">▶</span></div>`;
    card.addEventListener('click', () => { roundsModal.classList.add('hidden'); startSelectedRound(idx, false); });
    c.appendChild(card);
  });
}

function setLanguage(lang) {
  currentLang = lang; localStorage.setItem('tbb_lang', lang);
  document.getElementById('lang-ru').classList.toggle('active', lang === 'ru');
  document.getElementById('lang-en').classList.toggle('active', lang === 'en');
  document.querySelectorAll('[data-i18n]').forEach(el => { const k = el.getAttribute('data-i18n'); if (LANG[lang][k]) el.textContent = LANG[lang][k]; });
  renderRoundsMenu();
}
setLanguage(currentLang);
const tSound = document.getElementById('toggle-sound'), tVibro = document.getElementById('toggle-vibro'), tFx = document.getElementById('toggle-fx');
if (localStorage.getItem('tbb_sound') === 'false') { tSound.checked = false; sound.setSoundEnabled(false); }
if (localStorage.getItem('tbb_vibro') === 'false') { tVibro.checked = false; sound.setVibroEnabled(false); }
tFx.checked = fxEnabled;

const savedSens = localStorage.getItem('tbb_sens') || 'med';
tilt.setSensitivity(savedSens);
document.querySelectorAll('.sens-btn').forEach(b => b.classList.toggle('active', b.dataset.sens === savedSens));

document.getElementById('settings-btn').addEventListener('click', () => {
  settingsModal.classList.remove('hidden');
  const inGame = screens.game.classList.contains('active');
  document.getElementById('quit-to-menu-btn').classList.toggle('hidden', !inGame);
  if (inGame) { isPaused = true; sound.pause(); }
});
document.getElementById('close-settings-btn').addEventListener('click', () => {
  settingsModal.classList.add('hidden');
  if (isPaused) { isPaused = false; sound.play(); }
});
document.getElementById('quit-to-menu-btn').addEventListener('click', () => {
  settingsModal.classList.add('hidden'); isPaused = false; stopCurrentLoop = true; sound.pause();
  transitionTo(() => showScreen('start'));
});

document.getElementById('play-now-btn').addEventListener('click', () => startSelectedRound(0, false));
document.getElementById('open-rounds-btn').addEventListener('click', () => { renderRoundsMenu(); roundsModal.classList.remove('hidden'); });
document.getElementById('close-rounds-btn').addEventListener('click', () => roundsModal.classList.add('hidden'));

document.getElementById('open-admin-btn').addEventListener('click', () => {
  if (!adminUnlocked) {
    const pass = prompt('Введите пароль администратора:');
    if (pass !== 'qaz0506qaz') {
      if (pass !== null) alert('Неверный пароль!');
      return;
    }
    adminUnlocked = true;
  }
  settingsModal.classList.add('hidden');
  const box = document.getElementById('admin-rounds-fields'); box.innerHTML = '';
  ROUNDS.forEach((r, i) => {
    const inp = document.createElement('input'); inp.className = 'admin-input';
    inp.value = getRoundTitle(i); inp.dataset.idx = i;
    box.appendChild(inp);
  });
  adminModal.classList.remove('hidden');
});
document.getElementById('save-admin-btn').addEventListener('click', () => {
  document.querySelectorAll('.admin-input').forEach(inp => { customNames[inp.dataset.idx] = inp.value; });
  localStorage.setItem('tbb_names', JSON.stringify(customNames));
  renderRoundsMenu(); adminModal.classList.add('hidden');
  if (isPaused) { isPaused = false; sound.play(); }
});
document.getElementById('close-admin-btn').addEventListener('click', () => {
  adminModal.classList.add('hidden'); settingsModal.classList.remove('hidden');
});

document.getElementById('lang-ru').addEventListener('click', () => setLanguage('ru'));
document.getElementById('lang-en').addEventListener('click', () => setLanguage('en'));
tSound.addEventListener('change', e => { sound.setSoundEnabled(e.target.checked); localStorage.setItem('tbb_sound', e.target.checked); });
tVibro.addEventListener('change', e => {
  sound.setVibroEnabled(e.target.checked); localStorage.setItem('tbb_vibro', e.target.checked);
  if (e.target.checked) sound.vibrate([60, 40, 60]);
});
tFx.addEventListener('change', e => { fxEnabled = e.target.checked; localStorage.setItem('tbb_fx', e.target.checked); });
document.querySelectorAll('.sens-btn').forEach(btn => btn.addEventListener('click', () => {
  tilt.setSensitivity(btn.dataset.sens); localStorage.setItem('tbb_sens', btn.dataset.sens);
  document.querySelectorAll('.sens-btn').forEach(b => b.classList.toggle('active', b === btn));
}));

const recalBtn = document.getElementById('recalibrate-btn');
recalBtn.addEventListener('click', () => {
  tilt.calibrate(); sound.vibrate(30); recalBtn.textContent = LANG[currentLang].calibratedDone;
  setTimeout(() => { recalBtn.textContent = LANG[currentLang].recalibrateBtn; }, 1000);
});

document.getElementById('record-mode-btn').addEventListener('click', () => {
  const num = prompt('Введи номер раунда для записи (1, 2 или 3):', '1');
  const idx = parseInt(num, 10) - 1;
  if (idx >= 0 && idx < ROUNDS.length) { adminModal.classList.add('hidden'); startSelectedRound(idx, true); }
});
document.getElementById('copy-record-btn').addEventListener('click', () => {
  const area = document.getElementById('recorded-output'); area.select(); navigator.clipboard.writeText(area.value);
  document.getElementById('copy-record-btn').textContent = 'Скопировано!';
  setTimeout(() => { document.getElementById('copy-record-btn').textContent = 'Скопировать код'; }, 1200);
});
document.getElementById('close-record-btn').addEventListener('click', () => {
  document.getElementById('recorder-modal').classList.add('hidden'); transitionTo(() => showScreen('start'));
});

function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
  if (name === 'game') renderer.resize();
  if (name === 'start') renderRoundsMenu();
}

async function startSelectedRound(index, recordMode = false) {
  activeRoundIndex = index; isRecording = recordMode; stopCurrentLoop = false; sound.initContext();
  if (!sensorInitialized) { await tilt.init(); sensorInitialized = true; }
  isPaused = false;
  transitionTo(() => { showScreen('game'); runRound(index); });
}

// Уникальные и усложнённые паттерны ритма для каждого из 3 раундов на всю длину трека
function buildRoundNotes(roundIdx, totalBeats, fastBeat) {
  const list = [];
  let beat = 2.0, step = 0;
  const patterns = [
    ['left', 'right', 'forward', 'left', 'forward', 'right'],
    ['left', 'left', 'right', 'forward', 'right', 'right', 'left', 'forward'],
    ['left', 'forward', 'right', 'forward', 'left', 'right', 'left', 'forward', 'right']
  ];
  const pat = patterns[roundIdx] || patterns[0];

  while (beat < totalBeats - 3.5) {
    const isFast = beat >= fastBeat;
    const dir = pat[step % pat.length];
    let gap = 1.8;
    if (roundIdx === 0) gap = isFast ? 1.25 : 1.85;
    if (roundIdx === 1) gap = isFast ? (step % 3 === 0 ? 1.15 : 0.75) : 1.25;
    if (roundIdx === 2) gap = isFast ? (step % 4 === 0 ? 0.95 : 0.55) : 0.85;

    const note = { beat: Number(beat.toFixed(2)), dir };
    const holdChance = roundIdx === 0 ? 6 : (roundIdx === 1 ? 5 : 4);
    if (step % holdChance === holdChance - 1 && beat + 3 < totalBeats - 2) {
      note.holdBeats = roundIdx === 2 ? 2.5 : 1.8;
      beat += note.holdBeats;
    }
    list.push(note);
    beat += gap;
    step++;
  }
  return list;
}

async function runRound(index) {
  const texts = LANG[currentLang], rData = ROUNDS[index];
  let score = 0, playerHits = 0, recordedNotes = [], activeHold = null;

  overlay.title.textContent = isRecording ? 'ЗАПИСЬ РИТМА' : getRoundTitle(index);
  overlay.sub.textContent = isRecording ? 'Нажимай стрелки под бит!' : texts.getReady;
  overlay.box.classList.remove('hidden');

  await sound.loadTrack(rData.audioFile);
  if (!sound.hasAudioFile) overlay.sub.textContent = texts.noAudio;
  tilt.calibrate();

  setTimeout(() => {
    if (stopCurrentLoop) return;
    overlay.box.classList.add('hidden');
    if (!isPaused) sound.play();

    const beatDur = 60 / rData.bpm;
    const trackDuration = (sound.hasAudioFile && sound.audio.duration && isFinite(sound.audio.duration))
      ? sound.audio.duration : rData.totalBeats * beatDur;

    const totalTrackBeats = trackDuration / beatDur;
    const accelStartTime = trackDuration * 0.5;
    const notes = isRecording ? [] : buildRoundNotes(index, totalTrackBeats, totalTrackBeats * 0.5);

    let vTime = 0, lastFrame = performance.now(), lastKnock = -1, knockPulse = 0, currentPhrase = '', hitFb = null, fbTimer = 0, fbSpeed = rData.startSpeed;

    function loop(now) {
      if (stopCurrentLoop) return;
      const dt = Math.min((now - lastFrame) / 1000, 0.05); lastFrame = now;
      if (isPaused) { requestAnimationFrame(loop); return; }

      const curSpeed = sound.hasAudioFile ? sound.audio.playbackRate : fbSpeed;
      if (sound.hasAudioFile && !sound.audio.paused) vTime = sound.audio.currentTime;
      else vTime += dt * curSpeed;

      const curBeat = vTime / beatDur;
      const isFast = !isRecording && vTime >= accelStartTime;

      let speed = rData.startSpeed;
      if (isFast) {
        const prog = Math.min((vTime - accelStartTime) / (trackDuration - accelStartTime), 1);
        speed = rData.startSpeed + (rData.endSpeed - rData.startSpeed) * prog;
        sound.setSpeed(Number(speed.toFixed(2)));
        const kStep = Math.floor(curBeat / 5);
        if (kStep !== lastKnock) {
          lastKnock = kStep; knockPulse = 1;
          const phrases = LANG[currentLang].knockPhrases;
          currentPhrase = phrases[Math.floor(Math.random() * phrases.length)];
          sound.playKnockSound();
        }
      }
      fbSpeed = speed;

      if (knockPulse > 0) knockPulse = Math.max(0, knockPulse - dt * 1.1);
      if (fbTimer > 0) fbTimer -= dt; else hitFb = null;

      if (isRecording) {
        const dir = tilt.currentDirection;
        if (dir !== 'center' && !activeHold) {
          activeHold = { beat: Number(curBeat.toFixed(2)), dir, startTime: vTime };
          hitFb = dir; fbTimer = 0.15;
        } else if (activeHold && dir !== activeHold.dir) {
          const heldBeats = Number(((vTime - activeHold.startTime) / beatDur).toFixed(2));
          const item = { beat: activeHold.beat, dir: activeHold.dir };
          if (heldBeats >= 0.8) item.holdBeats = heldBeats;
          recordedNotes.push(item);
          activeHold = dir !== 'center' ? { beat: Number(curBeat.toFixed(2)), dir, startTime: vTime } : null;
        }
      } else {
        notes.forEach(n => {
          const diff = Math.abs(vTime - n.beat * beatDur);
          if (!n.hit && diff <= 0.22 && tilt.currentDirection === n.dir) {
            n.hit = true; playerHits++; score += 100; sound.vibrate(30); hitFb = n.dir; fbTimer = 0.15;
          }
          if (n.hit && n.holdBeats && vTime <= (n.beat + n.holdBeats) * beatDur && tilt.currentDirection === n.dir) {
            score += Math.round(dt * 150); hitFb = n.dir; fbTimer = 0.08;
          }
        });
      }

      renderer.draw({
        isFast, fxEnabled, knockPulse, knockPhrase: currentPhrase, score: isRecording ? recordedNotes.length : score,
        roundNum: index + 1, totalRounds: ROUNDS.length, notes,
        currentTime: vTime, beatDuration: beatDur, activeDir: tilt.currentDirection, hitFeedback: hitFb, texts: LANG[currentLang]
      });

      const isEnded = sound.hasAudioFile ? (sound.audio.ended || vTime >= trackDuration - 0.15) : (vTime >= trackDuration);
      if (isEnded) {
        sound.pause();
        if (isRecording) {
          isRecording = false;
          const formatted = 'notes: [\n' + recordedNotes.map(n => '      ' + JSON.stringify(n).replace(/"/g, "'")).join(',\n') + '\n    ]';
          document.getElementById('recorded-output').value = formatted;
          document.getElementById('recorder-modal').classList.remove('hidden');
        } else {
          finishRound(index, score, playerHits, notes.length);
        }
        return;
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }, 1500);
}

function finishRound(index, score, hits, total) {
  const texts = LANG[currentLang];
  transitionTo(() => {
    showScreen('end');
    const acc = total > 0 ? Math.round((hits / total) * 100) : 0;
    const stars = acc >= 85 ? 3 : (acc >= 50 ? 2 : 1);
    if (!savedStars[index] || stars > savedStars[index]) { savedStars[index] = stars; localStorage.setItem('tbb_stars', JSON.stringify(savedStars)); }
    document.getElementById('end-round-title').textContent = getRoundTitle(index);
    document.getElementById('stars-container').textContent = '⭐'.repeat(stars);
    document.getElementById('final-score-text').textContent = `${texts.score}: ${score}`;
    document.getElementById('final-acc-text').textContent = `${texts.accuracy}: ${acc}%`;
    document.getElementById('next-round-btn').style.display = (index + 1 < ROUNDS.length) ? 'block' : 'none';
  });
}

document.getElementById('next-round-btn').addEventListener('click', () => startSelectedRound(activeRoundIndex + 1, false));
document.getElementById('restart-btn').addEventListener('click', () => startSelectedRound(activeRoundIndex, false));
document.getElementById('menu-btn').addEventListener('click', () => transitionTo(() => showScreen('start')));
