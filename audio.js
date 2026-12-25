export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.buffer = null;
    this.source = null;
    this.gainNode = null;
    this.hasAudioFile = false;
    this.soundEnabled = true;
    this.vibroEnabled = true;
    this.isPlaying = false;
    this.playbackRate = 1.0;
    this.trackOffset = 0;
    this.lastSyncTime = 0;
  }

  initContext() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setSoundEnabled(en) {
    this.soundEnabled = en;
    if (this.gainNode && this.ctx) this.gainNode.gain.setValueAtTime(en ? 1 : 0, this.ctx.currentTime);
  }

  setVibroEnabled(en) { this.vibroEnabled = en; }

  vibrate(pattern) {
    if (this.vibroEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  }

  async loadTrack(src) {
    this.stop();
    this.initContext();
    this.hasAudioFile = false;
    this.buffer = null;
    try {
      const res = await fetch(src);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      this.buffer = await this.ctx.decodeAudioData(arr);
      this.hasAudioFile = true;
      this.trackOffset = 0;
      this.playbackRate = 1.0;
    } catch (e) {
      this.hasAudioFile = false;
    }
  }

  play() {
    if (!this.hasAudioFile || !this.buffer || this.isPlaying) return;
    this.initContext();
    this.source = this.ctx.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.playbackRate.value = this.playbackRate;
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = this.soundEnabled ? 1 : 0;
    this.source.connect(this.gainNode);
    this.gainNode.connect(this.ctx.destination);
    this.lastSyncTime = this.ctx.currentTime;
    this.source.start(0, this.trackOffset);
    this.isPlaying = true;
  }

  pause() {
    if (!this.isPlaying) return;
    this.trackOffset = this.getCurrentTime();
    try { this.source.stop(); } catch (e) {}
    this.source = null;
    this.isPlaying = false;
  }

  stop() {
    this.pause();
    this.trackOffset = 0;
  }

  getCurrentTime() {
    if (!this.isPlaying) return this.trackOffset;
    return this.trackOffset + (this.ctx.currentTime - this.lastSyncTime) * this.playbackRate;
  }

  getDuration() {
    return this.buffer ? this.buffer.duration : 0;
  }

  setSpeed(rate) {
    if (!this.hasAudioFile || Math.abs(this.playbackRate - rate) < 0.01) return;
    if (this.isPlaying && this.source) {
      this.trackOffset = this.getCurrentTime();
      this.lastSyncTime = this.ctx.currentTime;
      this.playbackRate = rate;
      this.source.playbackRate.setValueAtTime(rate, this.ctx.currentTime);
    } else {
      this.playbackRate = rate;
    }
  }
  playKnockSound() {
    this.vibrate([40, 70, 40]);
    if (!this.soundEnabled) return;
    this.initContext();
    const now = this.ctx.currentTime;
    [0, 0.15, 0.3].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(90, now + offset);
      osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.11);
      gain.gain.setValueAtTime(0.22, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.005, now + offset + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  }

  analyzeBeatAndSections(roundIdx, fallbackBpm, fallbackDur) {
    if (!this.hasAudioFile || !this.buffer) {
      return this.generateFallbackNotes(roundIdx, fallbackBpm, fallbackDur);
    }

    const data = this.buffer.getChannelData(0);
    const sr = this.buffer.sampleRate;
    const duration = this.buffer.duration;
    const winSize = Math.floor(sr * 0.05);
    const energies = [];

    for (let i = 0; i < data.length; i += winSize) {
      let sum = 0;
      for (let j = 0; j < winSize && i + j < data.length; j++) {
        sum += data[i + j] * data[i + j];
      }
      energies.push(Math.sqrt(sum / winSize));
    }

    const minGap = roundIdx === 0 ? 0.65 : (roundIdx === 1 ? 0.45 : 0.34);
    const hitTimes = [];
    let lastHit = 1.4;

    for (let i = 4; i < energies.length - 4; i++) {
      const t = i * 0.05;
      if (t > duration - 1.5 || t - lastHit < minGap) continue;
      const localAvg = (energies[i - 3] + energies[i - 2] + energies[i - 1] + energies[i + 1] + energies[i + 2]) / 5;
      if (energies[i] > localAvg * 1.24 && energies[i] > 0.035) {
        hitTimes.push(Number(t.toFixed(2)));
        lastHit = t;
      }
    }

    const sectionLen = 8.0;
    const numSec = Math.ceil(duration / sectionLen);
    const secProfiles = [];
    const secPatterns = [];
    const dirs = ['left', 'forward', 'right'];

    for (let s = 0; s < numSec; s++) {
      const startIdx = Math.floor((s * sectionLen) / 0.05);
      const endIdx = Math.min(energies.length, Math.floor(((s + 1) * sectionLen) / 0.05));
      let avgE = 0, peakCount = 0;
      for (let k = startIdx; k < endIdx; k++) {
        avgE += energies[k];
        if (k > 0 && energies[k] > energies[k - 1] * 1.25) peakCount++;
      }
      avgE /= Math.max(1, endIdx - startIdx);

      let matchedPattern = null;
      for (let prev = 0; prev < secProfiles.length; prev++) {
        const p = secProfiles[prev];
        if (Math.abs(p.avgE - avgE) < 0.025 && Math.abs(p.peakCount - peakCount) <= 4) {
          matchedPattern = secPatterns[prev];
          break;
        }
      }

      if (!matchedPattern) {
        matchedPattern = [];
        for (let m = 0; m < 16; m++) {
          const baseIdx = (s + m + roundIdx * (m % 2 + 1)) % 3;
          matchedPattern.push(dirs[baseIdx]);
        }
      }
      secProfiles.push({ avgE, peakCount });
      secPatterns.push(matchedPattern);
    }

    const notes = [];
    hitTimes.forEach((time, idx) => {
      const secIdx = Math.min(numSec - 1, Math.floor(time / sectionLen));
      const pat = secPatterns[secIdx];
      const dir = pat[idx % pat.length];
      const nextTime = hitTimes[idx + 1] || duration;
      const gapToNext = nextTime - time;
      const note = { time, dir };

      if (gapToNext >= 1.15 && idx % (roundIdx === 2 ? 4 : 5) === 3) {
        note.holdTime = Number(Math.min(1.4, gapToNext - 0.35).toFixed(2));
      }
      notes.push(note);
    });

    return notes.length > 5 ? notes : this.generateFallbackNotes(roundIdx, fallbackBpm, duration || fallbackDur);
  }

  generateFallbackNotes(roundIdx, bpm, duration) {
    const step = (60 / bpm) * (roundIdx === 0 ? 1.5 : (roundIdx === 1 ? 1.0 : 0.75));
    const dirs = ['left', 'right', 'forward', 'left', 'forward', 'right'];
    const notes = [];
    for (let t = 2.0, i = 0; t < duration - 2; t += step, i++) {
      notes.push({ time: Number(t.toFixed(2)), dir: dirs[(i + roundIdx) % dirs.length] });
    }
    return notes;
  }
}
