import { useEffect, useRef } from "react";

/** Chunky pixel snow drifting over the desktop. Purely decorative, ignores touches. */
export function Snow({ count = 90 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let w = 0;
    let h = 0;
    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    const flakes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: [3, 4, 6][Math.floor(Math.random() * 3)],
      speed: 0.4 + Math.random() * 1.2,
      drift: Math.random() * Math.PI * 2,
    }));
    let raf = 0;
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      for (const f of flakes) {
        f.y += f.speed;
        f.drift += 0.01;
        f.x += Math.sin(f.drift) * 0.4;
        if (f.y > h) {
          f.y = -f.size;
          f.x = Math.random() * w;
        }
        // Snap to a 2px grid for the pixel look.
        ctx.fillRect(Math.round(f.x / 2) * 2, Math.round(f.y / 2) * 2, f.size, f.size);
      }
      raf = requestAnimationFrame(frame);
    };
    frame();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [count]);

  return <canvas ref={ref} className="snow" aria-hidden />;
}
