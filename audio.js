export class SoundEngine {
  constructor() {
    this.audio = new Audio();
    this.ctx = null;
    this.hasAudioFile = true;
    this.soundEnabled = true;
    this.vibroEnabled = true;
  }

  setSoundEnabled(enabled) {
    this.soundEnabled = enabled;
    this.audio.muted = !enabled;
  }

  setVibroEnabled(enabled) {
    this.vibroEnabled = enabled;
  }

  vibrate(pattern) {
    if (this.vibroEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  }

  initContext() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  async loadTrack(src) {
    this.hasAudioFile = true;
    this.audio.src = src;
    this.audio.muted = !this.soundEnabled;
    this.audio.playbackRate = 1.0;
    try {
      await this.audio.play();
      this.audio.pause();
      this.audio.currentTime = 0;
    } catch (e) {
      this.hasAudioFile = false;
    }
  }

  play() {
    if (this.hasAudioFile) {
      this.audio.muted = !this.soundEnabled;
      this.audio.play().catch(() => {});
    }
  }

  pause() {
    this.audio.pause();
  }

  setSpeed(rate) {
    if (this.hasAudioFile && Math.abs(this.audio.playbackRate - rate) >= 0.04) {
      this.audio.playbackRate = rate;
    }
  }

  playKnockSound() {
    this.vibrate([35, 70, 35]);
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
}
