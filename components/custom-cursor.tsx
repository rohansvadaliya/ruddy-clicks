"use client";
import { useEffect, useRef, useState } from "react";

export default function CustomCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    setMounted(true);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX, ringY = mouseY;
    let velX = 0, velY = 0;
    let hovering = false;
    let clicking = false;
    let visible = false;
    let frameCount = 0;
    let raf: number;

    // ── Canvas particles ───────────────────────────────────
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; gold: boolean };
    const pts: P[] = [];

    const spawn = () => {
      const angle = Math.random() * Math.PI * 2;
      const spd = Math.random() * 1.1 + 0.2;
      pts.push({
        x: mouseX, y: mouseY,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 0.4,
        life: 0, max: 18 + Math.random() * 18,
        r: Math.random() * 2.2 + 0.8,
        gold: Math.random() > 0.45,
      });
    };

    // ── Spring physics constants ───────────────────────────
    const K = 0.13, D = 0.74;

    const loop = () => {
      raf = requestAnimationFrame(loop);
      frameCount++;

      // Spring
      velX = (velX + (mouseX - ringX) * K) * D;
      velY = (velY + (mouseY - ringY) * K) * D;
      ringX += velX;
      ringY += velY;

      // Dot
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${mouseX}px,${mouseY}px) translate(-50%,-50%)`;
        dotRef.current.style.opacity = visible && !hovering ? "1" : "0";
      }

      // Ring (always follows, hides on hover)
      if (ringRef.current) {
        const s = clicking ? 0.7 : 1;
        ringRef.current.style.transform = `translate(${ringX}px,${ringY}px) translate(-50%,-50%) scale(${s})`;
        ringRef.current.style.opacity = visible && !hovering ? "0.5" : "0";
      }

      // Pointer (shows on hover, snaps fast)
      if (pointerRef.current) {
        // Slight lag for pointer too — use ring position but faster
        pointerRef.current.style.transform = `translate(${ringX}px,${ringY}px) translate(-50%,-50%) scale(${clicking ? 0.85 : 1})`;
        pointerRef.current.style.opacity = visible && hovering ? "1" : "0";
      }

      // Particles
      if (frameCount % 2 === 0 && visible) spawn();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life++;
        const a = Math.max(0, 1 - p.life / p.max) * 0.65;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = p.gold ? "#c9a847" : "#1a5c38";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1 - p.life / p.max), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (p.life >= p.max) pts.splice(i, 1);
      }
    };
    raf = requestAnimationFrame(loop);

    // ── Events ─────────────────────────────────────────────
    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX; mouseY = e.clientY;
      visible = true;
      hovering = !!(e.target as HTMLElement).closest("a, button, [role='button'], select, input[type='submit'], label[for]");
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseleave", () => { visible = false; });
    document.addEventListener("mouseenter", () => { visible = true; });
    document.addEventListener("mousedown", () => { clicking = true; });
    document.addEventListener("mouseup", () => { clicking = false; });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("mousemove", onMove);
    };
  }, []);

  if (!mounted) return null;

  return (
    <>
      <style>{`* { cursor: none !important; }`}</style>

      {/* Particle layer */}
      <canvas ref={canvasRef} style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 99990 }} />

      {/* Default ring */}
      <div
        ref={ringRef}
        style={{
          position: "fixed", top: 0, left: 0,
          pointerEvents: "none", zIndex: 99997,
          width: 36, height: 36, borderRadius: "50%",
          border: "1.5px solid #1a5c38",
          transition: "opacity 0.2s, transform 0.05s",
          willChange: "transform",
        }}
      />

      {/* Default dot */}
      <div
        ref={dotRef}
        style={{
          position: "fixed", top: 0, left: 0,
          pointerEvents: "none", zIndex: 99999,
          width: 7, height: 7, borderRadius: "50%",
          background: "#c9a847",
          boxShadow: "0 0 7px rgba(201,168,71,0.7)",
          transition: "opacity 0.15s",
          willChange: "transform",
        }}
      />

      {/* Pointer indicator — shown on hover */}
      <div
        ref={pointerRef}
        style={{
          position: "fixed", top: 0, left: 0,
          pointerEvents: "none", zIndex: 99998,
          transition: "opacity 0.15s, transform 0.05s",
          willChange: "transform",
        }}
      >
        {/* Outer ring (gold on hover) */}
        <div style={{
          position: "absolute",
          width: 44, height: 44,
          borderRadius: "50%",
          border: "2px solid #c9a847",
          background: "rgba(201,168,71,0.08)",
          top: "50%", left: "50%",
          transform: "translate(-50%,-50%)",
          transition: "all 0.15s",
        }} />
        {/* Inner pointer arrow */}
        <div style={{
          position: "absolute",
          top: "50%", left: "50%",
          transform: "translate(-50%,-50%)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 3L19 12L12 13.5L8.5 20L5 3Z"
              fill="#1a5c38"
              stroke="#c9a847"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </>
  );
}
