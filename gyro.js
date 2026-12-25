export class TiltController {
  constructor() {
    this.baseBeta = null;
    this.currentDirection = 'center';
    this.isCalibrated = false;
    this.sideThreshold = 18;
    this.forwardThreshold = 15;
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

  async init() {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission !== 'granted') {
          alert('Permission for motion sensors is required!');
        }
      } catch (e) {
        console.warn(e);
      }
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
    const { beta, gamma } = event;
    if (beta === null || gamma === null) return;

    if (!this.isCalibrated) {
      this.baseBeta = beta;
      this.isCalibrated = true;
    }

    const deltaBeta = beta - this.baseBeta;

    if (gamma < -this.sideThreshold) {
      this.currentDirection = 'left';
    } else if (gamma > this.sideThreshold) {
      this.currentDirection = 'right';
    } else if (deltaBeta < -this.forwardThreshold) {
      this.currentDirection = 'forward';
    } else {
      this.currentDirection = 'center';
    }
  }
}

