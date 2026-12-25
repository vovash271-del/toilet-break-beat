import { LANG } from './lang.js';
import { TiltController } from './gyro.js';
import { SoundEngine } from './audio.js';
import { GameRenderer } from './graphics.js';
import { ROUNDS } from './rounds.js';
import { ShopManager } from './shop.js';

let currentLang = localStorage.getItem('tbb_lang') || 'ru';
let bwTheme = localStorage.getItem('tbb_bw') === 'true';
let fxEnabled = localStorage.getItem('tbb_fx') !== 'false';
let isPaused = false, sensorInitialized = false, activeRoundIndex = 0, isRecording = false, stopCurrentLoop = false;
let adminUnlocked = false;
let savedStars = JSON.parse(localStorage.getItem('tbb_stars') || '{}');
let customNames = JSON.parse(localStorage.getItem('tbb_names') || '{}');
let extraRounds = JSON.parse(localStorage.getItem('tbb_extra_rounds') || '[]');

function getAllRounds() { return [...ROUNDS, ...extraRounds]; }

const tilt = new TiltController(), sound = new SoundEngine(), shop = new ShopManager();
const canvas = document.getElementById('game-canvas'), renderer = new GameRenderer(canvas);
tilt.bindTouchZone(canvas);

const appShell = document.getElementById('app-shell');
const screens = { start: document.getElementById('start-screen'), game: document.getElementById('game-screen'), end: document.getElementById('end-screen') };
const overlay = { box: document.getElementById('round-overlay'), title: document.getElementById('overlay-title'), sub: document.getElementById('overlay-sub') };
const settingsModal = document.getElementById('settings-modal'), roundsModal = document.getElementById('rounds-modal');
const adminModal = document.getElementById('admin-modal'), shopModal = document.getElementById('shop-modal');
const transitionEl = document.getElementById('transition-screen'), tutScreen = document.getElementById('tutorial-screen');

if (!localStorage.getItem('tbb_tut_seen')) {
  setTimeout(() => tutScreen.classList.remove('hidden'), 2200);
}
const closeTutorial = () => { tutScreen.classList.add('hidden'); localStorage.setItem('tbb_tut_seen', '1'); };
document.getElementById('close-tutorial-x').addEventListener('click', closeTutorial);
document.getElementById('close-tutorial-btn').addEventListener('click', closeTutorial);

function transitionTo(callback) {
  transitionEl.classList.add('active');
  setTimeout(() => { callback(); setTimeout(() => transitionEl.classList.remove('active'), 420); }, 360);
}

function getRoundTitle(idx) {
  const all = getAllRounds();
  return customNames[idx] && customNames[idx].trim() ? customNames[idx] : (all[idx]?.title[currentLang] || `Раунд ${idx + 1}`);
}

function renderRoundsMenu() {
  const c = document.getElementById('rounds-list'); c.innerHTML = '';
  getAllRounds().forEach((r, idx) => {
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
function applyTheme(isBw) {
  bwTheme = isBw; localStorage.setItem('tbb_bw', isBw);
  appShell.classList.toggle('bw-theme', isBw);
  document.getElementById('theme-color').classList.toggle('active', !isBw);
  document.getElementById('theme-bw').classList.toggle('active', isBw);
}
applyTheme(bwTheme);
document.getElementById('theme-color').addEventListener('click', () => applyTheme(false));
document.getElementById('theme-bw').addEventListener('click', () => applyTheme(true));

const savedCtrl = localStorage.getItem('tbb_ctrl') || 'both';
tilt.setControlMode(savedCtrl);
document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.toggle('active', b.dataset.ctrl === savedCtrl));
document.querySelectorAll('.ctrl-btn').forEach(btn => btn.addEventListener('click', () => {
  tilt.setControlMode(btn.dataset.ctrl); localStorage.setItem('tbb_ctrl', btn.dataset.ctrl);
  document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.toggle('active', b === btn));
}));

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
  settingsModal.classList.add('hidden'); isPaused = false; stopCurrentLoop = true; sound.stop();
  transitionTo(() => showScreen('start'));
});

document.getElementById('play-now-btn').addEventListener('click', () => startSelectedRound(0, false));
document.getElementById('open-rounds-btn').addEventListener('click', () => { renderRoundsMenu(); roundsModal.classList.remove('hidden'); });
document.getElementById('close-rounds-btn').addEventListener('click', () => roundsModal.classList.add('hidden'));

document.getElementById('open-shop-btn').addEventListener('click', () => {
  shop.renderShop(document.getElementById('shop-items-grid'), document.getElementById('shop-stars-balance'), currentLang, savedStars);
  shopModal.classList.remove('hidden');
});
document.getElementById('close-shop-btn').addEventListener('click', () => shopModal.classList.add('hidden'));
document.getElementById('open-tut-btn').addEventListener('click', () => { settingsModal.classList.add('hidden'); tutScreen.classList.remove('hidden'); });

document.getElementById('open-admin-btn').addEventListener('click', () => {
  if (!adminUnlocked) {
    const pass = prompt('Введите пароль администратора:');
    if (pass !== 'qaz0506qaz') { if (pass !== null) alert('Неверный пароль!'); return; }
    adminUnlocked = true;
  }
  settingsModal.classList.add('hidden');
  const box = document.getElementById('admin-rounds-fields'); box.innerHTML = '';
  getAllRounds().forEach((r, i) => {
    const inp = document.createElement('input'); inp.className = 'admin-input';
    inp.value = getRoundTitle(i); inp.dataset.idx = i; box.appendChild(inp);
  });
  adminModal.classList.remove('hidden');
});
document.getElementById('save-admin-btn').addEventListener('click', () => {
  document.querySelectorAll('.admin-input').forEach(inp => { customNames[inp.dataset.idx] = inp.value; });
  localStorage.setItem('tbb_names', JSON.stringify(customNames));
  renderRoundsMenu(); adminModal.classList.add('hidden');
  if (isPaused) { isPaused = false; sound.play(); }
});
document.getElementById('add-round-admin-btn').addEventListener('click', () => {
  const nextNum = getAllRounds().length + 1;
  const title = prompt(`Название раунда ${nextNum}:`, `Раунд ${nextNum}`);
  if (!title) return;
  const file = prompt('Имя MP3-файла в папке music/:', `round${nextNum}.mp3`) || `round${nextNum}.mp3`;
  extraRounds.push({ title: { ru: title, en: title }, audioFile: `music/${file}`, bpm: 135, totalBeats: 40, startSpeed: 1.0, endSpeed: 1.5, notes: [] });
  localStorage.setItem('tbb_extra_rounds', JSON.stringify(extraRounds));
  renderRoundsMenu(); alert(`Раунд "${title}" добавлен!`);
});
document.getElementById('close-admin-btn').addEventListener('click', () => { adminModal.classList.add('hidden'); settingsModal.classList.remove('hidden'); });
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
  const all = getAllRounds();
  const num = prompt(`Введи номер раунда для записи (от 1 до ${all.length}):`, '1');
  const idx = parseInt(num, 10) - 1;
  if (idx >= 0 && idx < all.length) { adminModal.classList.add('hidden'); startSelectedRound(idx, true); }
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

async function runRound(index) {
  const texts = LANG[currentLang], rData = getAllRounds()[index];
  let score = 0, playerHits = 0, combo = 0, multiplier = 1, patience = 100;
  let recordedNotes = [], activeHold = null;

  overlay.title.textContent = isRecording ? 'ЗАПИСЬ РИТМА' : getRoundTitle(index);
  overlay.sub.textContent = isRecording ? 'Нажимай стрелки под бит!' : texts.getReady;
  overlay.box.classList.remove('hidden');

  await sound.loadTrack(rData.audioFile);
  if (!sound.hasAudioFile) overlay.sub.textContent = texts.noAudio;
  tilt.calibrate();

  const fallbackDur = (rData.totalBeats || 30) * (60 / (rData.bpm || 125));
  const trackDuration = sound.getDuration() > 1 ? sound.getDuration() : fallbackDur;
  const accelStartTime = trackDuration * 0.5;
  const notes = isRecording ? [] : sound.analyzeBeatAndSections(index, rData.bpm || 125, trackDuration);

  setTimeout(() => {
    if (stopCurrentLoop) return;
    overlay.box.classList.add('hidden');
    if (!isPaused) sound.play();

    let vTime = 0, lastFrame = performance.now(), lastKnockSec = -1, knockPulse = 0, currentPhrase = '', hitFb = null, fbTimer = 0, fbSpeed = rData.startSpeed || 1.0;

    function loop(now) {
      if (stopCurrentLoop) return;
      const dt = Math.min((now - lastFrame) / 1000, 0.05); lastFrame = now;
      if (isPaused) { requestAnimationFrame(loop); return; }

      if (sound.hasAudioFile && sound.isPlaying) vTime = sound.getCurrentTime();
      else vTime += dt * fbSpeed;

      const isFast = !isRecording && vTime >= accelStartTime;
      let speed = rData.startSpeed || 1.0;
      if (isFast) {
        const prog = Math.min((vTime - accelStartTime) / (trackDuration - accelStartTime), 1);
        speed = (rData.startSpeed || 1.0) + ((rData.endSpeed || 1.45) - (rData.startSpeed || 1.0)) * prog;
        sound.setSpeed(Number(speed.toFixed(2)));
        const kStep = Math.floor(vTime / 3.2);
        if (kStep !== lastKnockSec) {
          lastKnockSec = kStep; knockPulse = 1;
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
          activeHold = { time: Number(vTime.toFixed(2)), dir }; hitFb = dir; fbTimer = 0.15;
        } else if (activeHold && dir !== activeHold.dir) {
          const heldSec = Number((vTime - activeHold.time).toFixed(2));
          const item = { time: activeHold.time, dir: activeHold.dir };
          if (heldSec >= 0.45) item.holdTime = heldSec;
          recordedNotes.push(item);
          activeHold = dir !== 'center' ? { time: Number(vTime.toFixed(2)), dir } : null;
        }
      } else {
        notes.forEach(n => {
          const diff = Math.abs(vTime - n.time);
          if (!n.hit && !n.missed && diff <= 0.24 && tilt.currentDirection === n.dir) {
            n.hit = true; playerHits++; combo++;
            multiplier = combo >= 25 ? 8 : (combo >= 12 ? 4 : (combo >= 5 ? 2 : 1));
            score += 100 * multiplier;
            patience = Math.min(100, patience + 3);
            sound.vibrate(25); hitFb = n.dir; fbTimer = 0.15;
          } else if (!n.hit && !n.missed && vTime > n.time + 0.26) {
            n.missed = true; combo = 0; multiplier = 1;
            patience = Math.max(0, patience - 11);
            knockPulse = 0.8;
            const phrases = LANG[currentLang].knockPhrases;
            currentPhrase = phrases[Math.floor(Math.random() * phrases.length)];
          }
          if (n.hit && n.holdTime && vTime <= (n.time + n.holdTime) && tilt.currentDirection === n.dir) {
            score += Math.round(dt * 150 * multiplier); hitFb = n.dir; fbTimer = 0.08;
          }
        });
      }

      renderer.draw({
        isFast, fxEnabled, knockPulse, knockPhrase: currentPhrase, score: isRecording ? recordedNotes.length : score,
        combo, multiplier, patience, bwTheme, skins: shop.getEquippedSkins(),
        roundNum: index + 1, totalRounds: getAllRounds().length, notes,
        currentTime: vTime, activeDir: tilt.currentDirection, hitFeedback: hitFb, texts: LANG[currentLang]
      });

      if (!isRecording && patience <= 0) {
        sound.stop();
        finishRound(index, score, playerHits, notes.length, true);
        return;
      }

      if (vTime >= trackDuration - 0.1) {
        sound.stop();
        if (isRecording) {
          isRecording = false;
          const formatted = 'notes: [\n' + recordedNotes.map(n => '      ' + JSON.stringify(n).replace(/"/g, "'")).join(',\n') + '\n    ]';
          document.getElementById('recorded-output').value = formatted;
          document.getElementById('recorder-modal').classList.remove('hidden');
        } else {
          finishRound(index, score, playerHits, notes.length, false);
        }
        return;
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }, 1400);
}

function finishRound(index, score, hits, total, isFailed) {
  const texts = LANG[currentLang], all = getAllRounds();
  transitionTo(() => {
    showScreen('end');
    const acc = total > 0 ? Math.round((hits / total) * 100) : 0;
    const stars = isFailed ? 0 : (acc >= 80 ? 3 : (acc >= 45 ? 2 : 1));
    if (!isFailed && (!savedStars[index] || stars > savedStars[index])) {
      savedStars[index] = stars;
      localStorage.setItem('tbb_stars', JSON.stringify(savedStars));
    }
    document.getElementById('end-round-title').textContent = isFailed ? texts.roundFailed : getRoundTitle(index);
    document.getElementById('stars-container').textContent = isFailed ? '💥🚪💥' : '⭐'.repeat(stars);
    document.getElementById('final-score-text').textContent = `${texts.score}: ${score}`;
    document.getElementById('final-acc-text').textContent = `${texts.accuracy}: ${acc}%`;
    document.getElementById('next-round-btn').style.display = (!isFailed && index + 1 < all.length) ? 'block' : 'none';
  });
}

document.getElementById('next-round-btn').addEventListener('click', () => startSelectedRound(activeRoundIndex + 1, false));
document.getElementById('restart-btn').addEventListener('click', () => startSelectedRound(activeRoundIndex, false));
document.getElementById('menu-btn').addEventListener('click', () => transitionTo(() => showScreen('start')));
