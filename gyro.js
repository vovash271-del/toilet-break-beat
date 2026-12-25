export class TiltController {
  constructor() {
    this.baseBeta = null;
    this.currentDirection = 'center';
    this.touchDirection = null;
    this.isCalibrated = false;
    this.sideThreshold = 18;
    this.forwardThreshold = 15;
    this.controlMode = 'both';
    this.touchStartX = 0;
    this.touchStartY = 0;
  }

  setControlMode(mode) {
    this.controlMode = mode;
    if (mode === 'touch') this.currentDirection = this.touchDirection || 'center';
  }

  setSensitivity(level) {
    if (level === 'low') {
      this.sideThreshold = 25;
      this.forwardThreshold = 21;
    } else if (level === 'high') {
      this.sideThreshold = 12;
      this.forwardThreshold = 10;
    } else {
      this.sideThreshold = 18;
      this.forwardThreshold = 15;
    }
  }

  bindTouchZone(canvasEl) {
    const getZoneDir = (clientX) => {
      const rect = canvasEl.getBoundingClientRect();
      const relX = (clientX - rect.left) / rect.width;
      if (relX < 0.36) return 'left';
      if (relX > 0.64) return 'right';
      return 'forward';
    };

    canvasEl.addEventListener('pointerdown', (e) => {
      this.touchStartX = e.clientX;
      this.touchStartY = e.clientY;
      this.touchDirection = getZoneDir(e.clientX);
      this.currentDirection = this.touchDirection;
    });

    canvasEl.addEventListener('pointermove', (e) => {
      if (!this.touchDirection) return;
      const dx = e.clientX - this.touchStartX;
      const dy = e.clientY - this.touchStartY;
      if (Math.abs(dx) > 28 || Math.abs(dy) > 28) {
        if (Math.abs(dx) > Math.abs(dy)) {
          this.touchDirection = dx < 0 ? 'left' : 'right';
        } else if (dy < -22) {
          this.touchDirection = 'forward';
        }
        this.currentDirection = this.touchDirection;
      }
    });

    const releaseTouch = () => {
      this.touchDirection = null;
      this.currentDirection = 'center';
    };
    canvasEl.addEventListener('pointerup', releaseTouch);
    canvasEl.addEventListener('pointercancel', releaseTouch);
  }

  async init() {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission !== 'granted') console.warn('Gyro permission denied');
      } catch (e) {}
    }

    window.addEventListener('deviceorientation', (e) => this.handleOrientation(e));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') this.currentDirection = 'left';
      if (e.key === 'ArrowUp') this.currentDirection = 'forward';
      if (e.key === 'ArrowRight') this.currentDirection = 'right';
    });
    window.addEventListener('keyup', (e) => {
      if (['ArrowLeft', 'ArrowUp', 'ArrowRight'].includes(e.key)) {
        this.currentDirection = 'center';
      }
    });
  }

  calibrate() {
    this.isCalibrated = false;
  }

  handleOrientation(event) {
    if (this.controlMode === 'touch' || this.touchDirection) return;
    const { beta, gamma } = event;
    if (beta === null || gamma === null) return;

    if (!this.isCalibrated) {
      this.baseBeta = beta;
      this.isCalibrated = true;
    }

    const deltaBeta = beta - this.baseBeta;
    if (gamma < -this.sideThreshold) this.currentDirection = 'left';
    else if (gamma > this.sideThreshold) this.currentDirection = 'right';
    else if (deltaBeta < -this.forwardThreshold) this.currentDirection = 'forward';
    else this.currentDirection = 'center';
  }
}
