import confetti from "canvas-confetti";
import { confettiColors } from "./summary-screen";

let stopSnow: (() => void) | undefined;

export const stopSuccessSnow = () => stopSnow?.();

export const triggerSuccessConfetti = () => {
  if (new Date().getMonth() === 11) {
    if (
      stopSnow ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, {
      position: "fixed",
      inset: "0",
      width: "100vw",
      height: "100vh",
      pointerEvents: "none",
      zIndex: "100",
      filter: "drop-shadow(0 1px 2px rgba(50, 75, 95, 0.5))",
      transition: "opacity 600ms ease-out",
    });
    document.body.appendChild(canvas);
    const snowConfetti = confetti.create(canvas, {
      resize: true,
      disableForReducedMotion: true,
    });
    let stopped = false;
    stopSnow = () => {
      stopped = true;
      stopSnow = undefined;
      canvas.style.opacity = "0";
      window.setTimeout(() => {
        snowConfetti.reset();
        canvas.remove();
      }, 600);
    };

    const snow = (frame = 0) => {
      if (stopped) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        stopSuccessSnow();
        return;
      }

      if (frame % 4 === 0) {
        snowConfetti({
          particleCount: 2,
          startVelocity: 0,
          gravity: 0.35 + Math.random() * 0.5,
          drift: (Math.random() - 0.5) * 0.4,
          ticks: 1200,
          scalar: 0.8,
          flat: true,
          shapes: ["circle"],
          colors: ["#ffffff", "#f5faff", "#e8f4ff"],
          origin: { x: Math.random(), y: -0.05 },
          disableForReducedMotion: true,
        });
      }

      requestAnimationFrame(() => snow(frame + 1));
    };

    snow();
    return;
  }

  const end = Date.now() + 3000;
  const config: confetti.Options = {
    particleCount: 4,
    spread: 55,
    startVelocity: 60,
    colors: confettiColors,
    scalar: 1,
  };

  const frame = (i = 0) => {
    if (Date.now() > end) return;

    if (i % 4 === 0) {
      confetti({
        angle: 60,
        origin: { x: 0, y: 0.75 },
        ...config,
      });
      confetti({
        angle: 120,
        origin: { x: 1, y: 0.75 },
        ...config,
      });
    }

    requestAnimationFrame(() => frame(i + 1));
  };

  frame();
};

export const triggerFailureConfetti = () => {
  const defaults: confetti.Options = {
    angle: 120,
    spread: 360,
    scalar: 2,
    ticks: 500,
    startVelocity: 10,
    colors: confettiColors,
    flat: true,
  };

  const shoot = () => {
    confetti({
      ...defaults,
      particleCount: 20,
      shapes: [confetti.shapeFromText("😥")],
      origin: { x: 0.35, y: 0 },
    });

    confetti({
      ...defaults,
      particleCount: 10,
      shapes: [confetti.shapeFromText("❌")],
      origin: { x: 0.55, y: 0 },
    });
  };

  setTimeout(shoot, 0);
  setTimeout(shoot, 1500);
  setTimeout(shoot, 3000);
};
