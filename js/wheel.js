/**
 * Canvas 2D Wheel Engine
 * Handles high-resolution rendering, typography auto-scaling, pointer hit physics, and easing animations.
 */

const PALETTES = {
  vibrantPurple: [
    '#9333ea', '#a855f7', '#7e22ce', '#c084fc',
    '#f59e0b', '#ec4899', '#3b82f6', '#10b981',
    '#6366f1', '#14b8a6', '#f43f5e', '#8b5cf6'
  ],
  rainbow: [
    '#ef4444', '#f97316', '#f59e0b', '#10b981',
    '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
  ],
  pastelVibrant: [
    '#f472b6', '#c084fc', '#818cf8', '#60a5fa',
    '#34d399', '#fbbf24', '#fb923c', '#a78bfa'
  ],
  candyNeon: [
    '#ff007f', '#00f0ff', '#ffb703', '#7000ff',
    '#00ff66', '#ff0033', '#00e5ff', '#ff00ea'
  ],
  oceanSky: [
    '#0284c7', '#0ea5e9', '#38bdf8', '#7dd3fc',
    '#6366f1', '#8b5cf6', '#2dd4bf', '#059669'
  ]
};

class WheelEngine {
  constructor(canvasId = 'wheelCanvas', pointerId = 'wheelPointer') {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.pointerEl = document.getElementById(pointerId);

    this.items = [];
    this.currentAngle = 0; // In radians
    this.isSpinning = false;
    this.currentPalette = 'vibrantPurple';

    this.lastHitSegmentIndex = -1;
    this.onSpinEndCallback = null;

    // Retina display scaling
    this.setupHighDpi();
  }

  setupHighDpi() {
    if (!this.canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    const logicalSize = Math.min(rect.width || 900, 900);

    this.canvas.width = logicalSize * dpr;
    this.canvas.height = logicalSize * dpr;
    this.ctx.scale(dpr, dpr);
    this.logicalSize = logicalSize;
    this.radius = logicalSize / 2;
    this.center = logicalSize / 2;
  }

  setPalette(paletteName) {
    if (PALETTES[paletteName]) {
      this.currentPalette = paletteName;
      this.draw();
    }
  }

  setItems(names) {
    this.items = names.filter(n => n.trim().length > 0);
    this.draw();
  }

  getColors() {
    return PALETTES[this.currentPalette] || PALETTES.vibrantPurple;
  }

  draw() {
    if (!this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const center = this.center;
    const radius = this.radius - 12; // Margin for border
    const colors = this.getColors();
    const numItems = this.items.length;

    ctx.clearRect(0, 0, this.logicalSize, this.logicalSize);

    if (numItems === 0) {
      this.drawEmptyWheel(ctx, center, radius);
      return;
    }

    const sliceAngle = (Math.PI * 2) / numItems;

    ctx.save();
    ctx.translate(center, center);

    // Draw Slices
    for (let i = 0; i < numItems; i++) {
      const startAngle = this.currentAngle + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;
      const color = colors[i % colors.length];

      // Draw Pie Segment
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startAngle, endAngle);
      ctx.closePath();

      ctx.fillStyle = color;
      ctx.fill();

      // Divider Line
      ctx.lineWidth = numItems > 30 ? 1 : 2;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      // Draw Slice Text
      this.drawSliceText(ctx, this.items[i], startAngle, sliceAngle, radius, numItems);
    }

    // Outer Wheel Rim / Ring
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.restore();
  }

  drawEmptyWheel(ctx, center, radius) {
    ctx.save();
    ctx.translate(center, center);

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#f3e8ff';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#c084fc';
    ctx.stroke();

    ctx.fillStyle = '#7e22ce';
    ctx.font = '600 24px Kanit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('กรุณาใส่รายชื่อนักเรียนทางขวา', 0, 0);

    ctx.restore();
  }

  drawSliceText(ctx, text, startAngle, sliceAngle, radius, totalCount) {
    ctx.save();

    // Angle to center of the slice
    const midAngle = startAngle + sliceAngle / 2;
    ctx.rotate(midAngle);

    // Dynamic Font Sizing based on slice count and text length
    let fontSize = 22;
    if (totalCount > 40) fontSize = 11;
    else if (totalCount > 25) fontSize = 14;
    else if (totalCount > 15) fontSize = 17;
    else if (totalCount > 8) fontSize = 20;
    else fontSize = 24;

    // Truncate if exceptionally long
    let displayText = text;
    if (displayText.length > 24) {
      displayText = displayText.substring(0, 22) + '...';
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${fontSize}px 'Kanit', sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 1;

    // Position text towards the outer perimeter
    const textRadius = radius - 24;
    ctx.fillText(displayText, textRadius, 0);

    ctx.restore();
  }

  /**
   * Spin the wheel to a random item with smooth easing physics
   */
  spin(durationSeconds = 6, onEndCallback = null) {
    if (this.isSpinning || this.items.length === 0) return;

    this.isSpinning = true;
    this.onSpinEndCallback = onEndCallback;

    // Random Cryptographic Winner Selection
    const cryptoRandom = this.getCryptoRandom();
    const winningIndex = Math.floor(cryptoRandom * this.items.length);

    const sliceAngle = (Math.PI * 2) / this.items.length;

    // The pointer is positioned on the RIGHT side of the wheel (angle = 0 in Canvas coordinates)
    // Target slice midpoint should align with 0 radians (modulo 2PI)
    const targetSliceMidpoint = winningIndex * sliceAngle + sliceAngle / 2;

    // Additional full rotations (between 7 to 12 full turns for suspense)
    const fullRotations = Math.PI * 2 * (8 + Math.floor(Math.random() * 4));

    // Slight random offset inside the winning slice (avoid landing exactly on divider edges)
    const sliceJitter = (Math.random() - 0.5) * (sliceAngle * 0.7);

    // Calculate delta rotation
    // Pointer is at 0 rad. Item i center is at: currentAngle + i * sliceAngle + sliceAngle/2 = 0 (mod 2pi)
    // So final Angle mod 2PI = - (winningIndex * sliceAngle + sliceAngle/2)
    const currentAngleNorm = this.currentAngle % (Math.PI * 2);
    let targetAngle = fullRotations - targetSliceMidpoint + sliceJitter;

    const startAngle = this.currentAngle;
    const totalRotation = targetAngle + (Math.PI * 4); // Extra spin
    const startTime = performance.now();
    const durationMs = durationSeconds * 1000;

    let lastTickAngle = startAngle;

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / durationMs, 1);

      // Custom Ease Out Quintic (Fast acceleration, long dramatic slow down)
      const easeProgress = this.easeOutQuint(progress);

      this.currentAngle = startAngle + totalRotation * easeProgress;
      this.draw();

      // Check pointer tick collision
      this.checkPointerTick(sliceAngle);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.isSpinning = false;
        const actualWinner = this.getWinnerAtPointer();
        if (this.onSpinEndCallback) {
          this.onSpinEndCallback(actualWinner);
        }
      }
    };

    requestAnimationFrame(animate);
  }

  checkPointerTick(sliceAngle) {
    // Current angle normalized to determine which slice pointer is crossing
    const pointerAngle = 0; // Pointer is at 0 rad (right edge)
    const normalized = (pointerAngle - this.currentAngle) % (Math.PI * 2);
    const positiveAngle = normalized < 0 ? normalized + Math.PI * 2 : normalized;
    const currentSliceIdx = Math.floor(positiveAngle / sliceAngle);

    if (currentSliceIdx !== this.lastHitSegmentIndex) {
      this.lastHitSegmentIndex = currentSliceIdx;

      // Play tick audio
      if (window.soundEngine) {
        window.soundEngine.playTick();
      }

      // Pointer needle visual hit bounce
      if (this.pointerEl) {
        this.pointerEl.classList.remove('hit');
        // Force reflow
        void this.pointerEl.offsetWidth;
        this.pointerEl.classList.add('hit');
      }
    }
  }

  getWinnerAtPointer() {
    if (this.items.length === 0) return null;
    const sliceAngle = (Math.PI * 2) / this.items.length;
    const pointerAngle = 0;
    const normalized = (pointerAngle - this.currentAngle) % (Math.PI * 2);
    const positiveAngle = normalized < 0 ? normalized + Math.PI * 2 : normalized;
    const index = Math.floor(positiveAngle / sliceAngle) % this.items.length;
    return this.items[index];
  }

  easeOutQuint(x) {
    return 1 - Math.pow(1 - x, 5);
  }

  getCryptoRandom() {
    if (window.crypto && window.crypto.getRandomValues) {
      const array = new Uint32Array(1);
      window.crypto.getRandomValues(array);
      return array[0] / (0xffffffff + 1);
    }
    return Math.random();
  }
}

// Global instance
window.WheelEngine = WheelEngine;
