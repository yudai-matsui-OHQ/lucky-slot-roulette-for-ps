import confetti from 'canvas-confetti';

/** 当選発表の紙吹雪 */
export function fireConfetti() {
  const defaults = { spread: 80, ticks: 100, gravity: 0.8, decay: 0.94, startVelocity: 30 };

  confetti({ ...defaults, particleCount: 80, origin: { x: 0.15, y: 0.6 }, angle: 60 });
  confetti({ ...defaults, particleCount: 80, origin: { x: 0.85, y: 0.6 }, angle: 120 });

  setTimeout(() => {
    confetti({
      ...defaults,
      particleCount: 50,
      origin: { x: 0.5, y: 0.3 },
      spread: 120,
      startVelocity: 40,
      colors: ['#f59e0b', '#3b82f6', '#22c55e', '#ef4444', '#8b5cf6'],
    });
  }, 300);
}
