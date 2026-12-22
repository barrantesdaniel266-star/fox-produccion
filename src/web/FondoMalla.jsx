import React, { useEffect, useRef } from "react";

// Fondo de malla eslabonada que se hunde al pasar el puntero y rebota como alambre real.
// Solo anima mientras se mueve; quieta, no consume nada. Va dentro de una sección con position:relative.
export default function FondoMalla({ color = "rgba(201,206,212,.17)", paso = 46 }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, sec = cv.parentElement, ctx = cv.getContext("2d");
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let nodos = [], cols = 0, filas = 0, raf = 0, mouse = null;
    const armar = () => {
      const w = sec.clientWidth, h = sec.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
      cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      const p = w < 600 ? paso * 0.8 : paso;
      cols = Math.ceil(w / (p / 2)) + 2; filas = Math.ceil(h / (p / 2)) + 2;
      nodos = [];
      for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) if ((i + j) % 2 === 0) { const x = i * p / 2, y = j * p / 2; nodos[j * cols + i] = { x, y, dx: 0, dy: 0, vx: 0, vy: 0 }; }
      pintar();
    };
    const pintar = () => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.beginPath();
      for (let j = 0; j < filas - 1; j++) for (let i = 0; i < cols; i++) {
        const a = nodos[j * cols + i]; if (!a) continue;
        for (const k of [i - 1, i + 1]) {
          const b = k >= 0 && k < cols && nodos[(j + 1) * cols + k];
          if (b) { ctx.moveTo(a.x + a.dx, a.y + a.dy); ctx.lineTo(b.x + b.dx, b.y + b.dy); }
        }
      }
      ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
    };
    const paso_ = () => {
      let vivo = false;
      for (const n of nodos) {
        if (!n) continue;
        if (mouse) {
          const x = n.x - mouse[0], y = n.y - mouse[1], r = Math.hypot(x, y);
          if (r < 140 && r > 1) { const f = (1 - r / 140) * 2.2; n.vx += x / r * f; n.vy += y / r * f; }
        }
        n.vx = (n.vx - n.dx * 0.06) * 0.87; n.vy = (n.vy - n.dy * 0.06) * 0.87;
        n.dx += n.vx; n.dy += n.vy;
        if (Math.abs(n.vx) + Math.abs(n.vy) > 0.04) vivo = true;
      }
      pintar();
      raf = vivo ? requestAnimationFrame(paso_) : 0;
    };
    const despertar = () => { if (!raf && !quieto) raf = requestAnimationFrame(paso_); };
    const mover = e => { const b = cv.getBoundingClientRect(); mouse = [e.clientX - b.left, e.clientY - b.top]; despertar(); };
    const salir = () => { mouse = null; };
    const ro = new ResizeObserver(armar); ro.observe(sec);
    sec.addEventListener("pointermove", mover); sec.addEventListener("pointerdown", mover);
    sec.addEventListener("pointerleave", salir); sec.addEventListener("pointerup", salir); sec.addEventListener("pointercancel", salir);
    // Una sola onda al entrar en pantalla.
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || quieto) return;
      io.disconnect();
      for (const n of nodos) if (n) n.vy += Math.sin(n.x / 90 + n.y / 140) * 5;
      despertar();
    }, { threshold: 0.15 });
    io.observe(sec);
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      for (const t of ["pointermove", "pointerdown"]) sec.removeEventListener(t, mover);
      for (const t of ["pointerleave", "pointerup", "pointercancel"]) sec.removeEventListener(t, salir);
    };
  }, [color, paso]);
  return <canvas ref={ref} className="fondo-malla" aria-hidden="true" />;
}
