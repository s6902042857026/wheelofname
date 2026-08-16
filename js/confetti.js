/**
 * Confetti Celebration Engine
 * High performance canvas confetti particle system for triumphant classroom celebrations.
 */

class ConfettiEngine {
  constructor(canvasId = 'confettiCanvas') {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.particles = [];
    this.animationFrame = null;
    this.isActive = false;

    this.colors = [
      '#a855f7', '#9333ea', '#7e22ce', // Vibrant Purples
      '#f59e0b', '#fbbf24', '#fef08a', // Gold / Yellow
      '#ec4899', '#f43f5e', '#3b82f6', // Pink / Rose / Blue
      '#10b981', '#06b6d4', '#84cc16'  // Emerald / Cyan / Lime
    ];

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  /**
   * Trigger a grand celebration blast
   */
  startCelebration(durationMs = 4000) {
    this.resize();
    this.particles = [];
    this.isActive = true;

    // Create central explosion & side cannons
    this.spawnCannonBurst(this.canvas.width * 0.5, this.canvas.height * 0.45, 140);
    this.spawnCannonBurst(this.canvas.width * 0.2, this.canvas.height * 0.6, 70, 45);
    this.spawnCannonBurst(this.canvas.width * 0.8, this.canvas.height * 0.6, 70, -45);

    // Continuous mini showers for a few seconds
    const showerInterval = setInterval(() => {
      if (!this.isActive) {
        clearInterval(showerInterval);
        return;
      }
      this.spawnRainBurst(30);
    }, 400);

    setTimeout(() => {
      clearInterval(showerInterval);
    }, durationMs * 0.65);

    setTimeout(() => {
      this.stop();
    }, durationMs);

    if (!this.animationFrame) {
      this.render();
    }
  }

  spawnCannonBurst(x, y, count = 100, baseAngle = null) {
    for (let i = 0; i < count; i++) {
      let angle;
      if (baseAngle !== null) {
        // Directed angle in radians with spread
        const rad = (baseAngle - 90) * (Math.PI / 180);
        angle = rad + (Math.random() - 0.5) * 1.2;
      } else {
        // Full radial explosion
        angle = Math.random() * Math.PI * 2;
      }

      const speed = Math.random() * 14 + 6;
      const size = Math.random() * 8 + 6;

      this.particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (baseAngle !== null ? 6 : 2),
        gravity: 0.28,
        drag: 0.96,
        size: size,
        color: this.colors[Math.floor(Math.random() * this.colors.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 16,
        shape: Math.random() > 0.3 ? 'rect' : 'circle',
        opacity: 1,
        fadeSpeed: 0.005 + Math.random() * 0.005
      });
    }
  }

  spawnRainBurst(count = 20) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: -20,
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 5 + 3,
        gravity: 0.15,
        drag: 0.99,
        size: Math.random() * 8 + 5,
        color: this.colors[Math.floor(Math.random() * this.colors.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 12,
        shape: Math.random() > 0.4 ? 'rect' : 'star',
        opacity: 1,
        fadeSpeed: 0.004 + Math.random() * 0.004
      });
    }
  }

  render() {
    if (!this.ctx || !this.canvas) return;

    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      // Physics update
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotationSpeed;
      p.opacity -= p.fadeSpeed;

      if (p.opacity <= 0 || p.y > this.canvas.height + 40) {
        this.particles.splice(i, 1);
        continue;
      }

      // Draw particle
      this.ctx.save();
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate((p.rotation * Math.PI) / 180);
      this.ctx.globalAlpha = Math.max(0, p.opacity);
      this.ctx.fillStyle = p.color;

      if (p.shape === 'rect') {
        this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.5);
      } else if (p.shape === 'circle') {
        this.ctx.beginPath();
        this.ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        this.ctx.fill();
      } else {
        // Diamond / Star
        this.ctx.beginPath();
        this.ctx.moveTo(0, -p.size);
        this.ctx.lineTo(p.size * 0.6, 0);
        this.ctx.lineTo(0, p.size);
        this.ctx.lineTo(-p.size * 0.6, 0);
        this.ctx.closePath();
        this.ctx.fill();
      }

      this.ctx.restore();
    }

    if (this.particles.length > 0) {
      this.animationFrame = requestAnimationFrame(() => this.render());
    } else {
      this.isActive = false;
      this.animationFrame = null;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  stop() {
    this.isActive = false;
  }
}

// Global instance
window.confettiEngine = new ConfettiEngine();
