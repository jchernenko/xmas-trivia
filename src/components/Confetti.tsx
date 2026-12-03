import { useEffect, useRef } from "react";

const COLORS = ["#d23030", "#2f9a48", "#ffd94a", "#ffffff", "#1084d0"];

/**
 * A pixel-confetti burst over the whole screen. Change `burst` to fire again. Ignores touches,
 * and skips itself for viewers who prefer reduced motion.
 */
export function Confetti({ burst }: { burst: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!burst || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    const bits = Array.from({ length: 180 }, () => ({
      x: w / 2 + (Math.random() - 0.5) * w * 0.3,
      y: h * 0.45,
      vx: (Math.random() - 0.5) * 22,
      vy: -8 - Math.random() * 16,
      size: 6 + Math.floor(Math.random() * 3) * 3,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));
    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const b of bits) {
        b.vy += 0.45;
        b.vx *= 0.985;
        b.x += b.vx;
        b.y += b.vy;
        ctx.fillStyle = b.color;
        ctx.fillRect(Math.round(b.x / 3) * 3, Math.round(b.y / 3) * 3, b.size, b.size);
      }
      if (now - start < 3500) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [burst]);
  return <canvas ref={ref} className="confetti" aria-hidden />;
}
