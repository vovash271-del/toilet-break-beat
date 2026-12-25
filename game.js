import { LANG } from './lang.js';
import { TiltController } from './gyro.js';
import { SoundEngine } from './audio.js';
import { GameRenderer } from './graphics.js';
import { ROUNDS } from './rounds.js';

let currentLang = localStorage.getItem('tbb_lang') || 'ru';
let fxEnabled = localStorage.getItem('tbb_fx') !== 'false';
let isPaused = false, sensorInitialized = false, activeRoundIndex = 0;
let savedStars = JSON.parse(localStorage.getItem('tbb_stars') || '{}');

const tilt = new TiltController();
const sound = new SoundEngine();
const canvas = document.getElementById('game-canvas');
const renderer = new GameRenderer(canvas);

const screens = {
  start: document.getElementById('start-screen'),
  game: document.getElementById('game-screen'),
  end: document.getElementById('end-screen')
};

const overlay = {
  box: document.getElementById('round-overlay'),
  title: document.getElementById('overlay-title'),
  sub: document.getElementById('overlay-sub')
};

const settingsModal = document.getElementById('settings-modal');
const toggleSound = document.getElementById('toggle-sound');
const toggleVibro = document.getElementById('toggle-vibro');
const toggleFx = document.getElementById('toggle-fx');
const sensButtons = document.querySelectorAll('.sens-btn');
const recalibrateBtn = document.getElementById('recalibrate-btn');

function renderRoundsMenu() {
  const container = document.getElementById('rounds-list');
  container.innerHTML = '';

  ROUNDS.forEach((round, idx) => {
    const starsCount = savedStars[idx] || 0;
    const starsText = starsCount > 0 ? '⭐'.repeat(starsCount) : '☆☆☆';
    const card = document.createElement('button');
    card.className = 'round-card';
    card.innerHTML = `
      <div class="round-card-info">
        <span class="round-card-title">${round.title[currentLang]}</span>
        <span class="round-card-meta">${round.bpm} BPM • ${round.startSpeed}x → ${round.endSpeed}x</span>
      </div>
      <div class="round-card-right">
        <span class="round-stars">${starsText}</span>
        <span class="play-badge">▶</span>
      </div>
    `;
    card.addEventListener('click', () => startSelectedRound(idx));
    container.appendChild(card);
  });
}

function setLanguage(lang) {
  currentLang = lang;
  localStorage.setItem('tbb_lang', lang);
  document.getElementById('lang-ru').classList.toggle('active', lang === 'ru');
  document.getElementById('lang-en').classList.toggle('active', lang === 'en');
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (LANG[lang][key]) el.textContent = LANG[lang][key];
  });
  renderRoundsMenu();
}

setLanguage(currentLang);

if (localStorage.getItem('tbb_sound') === 'false') { toggleSound.checked = false; sound.setSoundEnabled(false); }
if (localStorage.getItem('tbb_vibro') === 'false') { toggleVibro.checked = false; sound.setVibroEnabled(false); }
toggleFx.checked = fxEnabled;

const savedSens = localStorage.getItem('tbb_sens') || 'med';
tilt.setSensitivity(savedSens);
sensButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.sens === savedSens));

document.getElementById('settings-btn').addEventListener('click', () => {
  settingsModal.classList.remove('hidden');
  if (screens.game.classList.contains('active')) { isPaused = true; sound.pause(); }
});

document.getElementById('close-settings-btn').addEventListener('click', () => {
  settingsModal.classList.add('hidden');
  if (isPaused) { isPaused = false; sound.play(); }
});

document.getElementById('lang-ru').addEventListener('click', () => setLanguage('ru'));
document.getElementById('lang-en').addEventListener('click', () => setLanguage('en'));
toggleSound.addEventListener('change', (e) => { sound.setSoundEnabled(e.target.checked); localStorage.setItem('tbb_sound', e.target.checked); });
toggleVibro.addEventListener('change', (e) => { sound.setVibroEnabled(e.target.checked); localStorage.setItem('tbb_vibro', e.target.checked); if (e.target.checked) sound.vibrate(40); });
toggleFx.addEventListener('change', (e) => { fxEnabled = e.target.checked; localStorage.setItem('tbb_fx', e.target.checked); });

sensButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const level = btn.dataset.sens;
    tilt.setSensitivity(level); localStorage.setItem('tbb_sens', level);
    sensButtons.forEach(b => b.classList.toggle('active', b === btn));
  });
});

recalibrateBtn.addEventListener('click', () => {
  tilt.calibrate(); sound.vibrate(30);
  recalibrateBtn.textContent = LANG[currentLang].calibratedDone;
  setTimeout(() => { recalibrateBtn.textContent = LANG[currentLang].recalibrateBtn; }, 1000);
});
function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
  if (name === 'game') renderer.resize();
  if (name === 'start') renderRoundsMenu();
}

async function startSelectedRound(index) {
  activeRoundIndex = index;
  sound.initContext();
  if (!sensorInitialized) {
    await tilt.init();
    sensorInitialized = true;
  }
  isPaused = false;
  showScreen('game');
  runRound(index);
}

async function runRound(index) {
  const texts = LANG[currentLang];
  const roundData = ROUNDS[index];
  const notes = JSON.parse(JSON.stringify(roundData.notes));

  let score = 0, playerHits = 0;
  const totalPossibleHits = notes.length;

  overlay.title.textContent = roundData.title[currentLang];
  overlay.sub.textContent = texts.getReady;
  overlay.box.classList.remove('hidden');

  await sound.loadTrack(roundData.audioFile);
  if (!sound.hasAudioFile) overlay.sub.textContent = texts.noAudio;

  tilt.calibrate();

  setTimeout(() => {
    overlay.box.classList.add('hidden');
    if (!isPaused) sound.play();

    const beatDuration = 60 / roundData.bpm;
    let virtualTime = 0, lastFrameTime = performance.now();
    let lastKnockBeat = -1, knockPulse = 0;
    let hitFeedback = null, feedbackTimer = 0;
    let currentSpeedFallback = roundData.startSpeed;

    function loop(now) {
      const dt = (now - lastFrameTime) / 1000;
      lastFrameTime = now;

      if (isPaused) { requestAnimationFrame(loop); return; }

      const activeTexts = LANG[currentLang];
      const currentSpeed = sound.hasAudioFile ? sound.audio.playbackRate : currentSpeedFallback;

      if (sound.hasAudioFile && !sound.audio.paused) {
        virtualTime = sound.audio.currentTime;
      } else {
        virtualTime += dt * currentSpeed;
      }

      const currentBeat = virtualTime / beatDuration;
      const isFast = currentBeat >= roundData.accelStartBeat;

      let speed = roundData.startSpeed;
      if (isFast) {
        const accelProgress = Math.min((currentBeat - roundData.accelStartBeat) / (roundData.totalBeats - roundData.accelStartBeat), 1);
        speed = roundData.startSpeed + (roundData.endSpeed - roundData.startSpeed) * accelProgress;
        sound.setSpeed(Number(speed.toFixed(2)));

        const knockStep = Math.floor(currentBeat / 4);
        if (knockStep !== lastKnockBeat) {
          lastKnockBeat = knockStep;
          knockPulse = 1.0;
          sound.playKnockSound();
        }
      }
      currentSpeedFallback = speed;

      if (knockPulse > 0) knockPulse = Math.max(0, knockPulse - dt * 1.4);
      if (feedbackTimer > 0) feedbackTimer -= dt;
      else hitFeedback = null;

      notes.forEach(note => {
        const noteTime = note.beat * beatDuration;
        const diff = Math.abs(virtualTime - noteTime);

        if (!note.hit && diff <= 0.22 && tilt.currentDirection === note.dir) {
          note.hit = true;
          playerHits++;
          score += 100;
          sound.vibrate(25);
          hitFeedback = note.dir;
          feedbackTimer = 0.15;
        }

        if (note.hit && note.holdBeats) {
          const endTime = (note.beat + note.holdBeats) * beatDuration;
          if (virtualTime <= endTime && tilt.currentDirection === note.dir) {
            score += Math.round(dt * 150);
            hitFeedback = note.dir;
            feedbackTimer = 0.08;
          }
        }
      });

      renderer.draw({
        isFast, fxEnabled, knockPulse, score,
        roundNum: index + 1, totalRounds: ROUNDS.length,
        notes, currentTime: virtualTime, beatDuration,
        activeDir: tilt.currentDirection, hitFeedback, texts: activeTexts
      });

      if (currentBeat >= roundData.totalBeats) {
        sound.pause();
        finishRound(index, score, playerHits, totalPossibleHits);
        return;
      }

      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }, 1500);
}

function finishRound(index, score, playerHits, totalPossibleHits) {
  const texts = LANG[currentLang];
  showScreen('end');

  const accuracy = totalPossibleHits > 0 ? Math.round((playerHits / totalPossibleHits) * 100) : 0;
  let starsCount = 1;
  if (accuracy >= 85) starsCount = 3;
  else if (accuracy >= 50) starsCount = 2;

  if (!savedStars[index] || starsCount > savedStars[index]) {
    savedStars[index] = starsCount;
    localStorage.setItem('tbb_stars', JSON.stringify(savedStars));
  }

  document.getElementById('end-round-title').textContent = ROUNDS[index].title[currentLang];
  document.getElementById('stars-container').textContent = '⭐'.repeat(starsCount);
  document.getElementById('final-score-text').textContent = `${texts.score}: ${score}`;
  document.getElementById('final-acc-text').textContent = `${texts.accuracy}: ${accuracy}%`;

  const nextBtn = document.getElementById('next-round-btn');
  nextBtn.style.display = (index + 1 < ROUNDS.length) ? 'block' : 'none';
}

document.getElementById('next-round-btn').addEventListener('click', () => startSelectedRound(activeRoundIndex + 1));
document.getElementById('restart-btn').addEventListener('click', () => startSelectedRound(activeRoundIndex));
document.getElementById('menu-btn').addEventListener('click', () => showScreen('start'));
