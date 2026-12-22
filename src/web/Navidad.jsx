// Temporada de diciembre: nieve que se mueve con el puntero, luces que se encienden al tocarlas y gorro para el logo.
import React, { useEffect, useRef, useState } from "react";

const hoy = new Date();
export const ES_NAVIDAD = hoy.getMonth() === 11 || (hoy.getMonth() === 0 && hoy.getDate() <= 10);

export function Nieve() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, x = c.getContext("2d");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let w = 0, h = 0, copos = [], raf = 0, visible = true;
    const raton = { x: -999, y: -999 };
    const nuevo = (px, py, v = 0) => ({ x: px ?? Math.random() * w, y: py ?? Math.random() * h, r: 1 + Math.random() * 2.6, vx: v ? (Math.random() - .5) * v : 0, vy: v ? (Math.random() - .5) * v : 0, extra: !!v });
    const medir = () => { w = c.width = c.offsetWidth; h = c.height = c.offsetHeight; copos = Array.from({ length: Math.min(130, Math.round(w / 11)) }, () => nuevo()); };
    const zona = c.parentElement;
    const mover = e => { const b = c.getBoundingClientRect(); raton.x = e.clientX - b.left; raton.y = e.clientY - b.top; };
    const tocar = e => { if (e.target.closest("button,a,input,video")) return; mover(e); for (let i = 0; i < 24; i++) copos.push(nuevo(raton.x, raton.y, 7)); copos = copos.slice(-320); };
    const pintar = () => {
      x.clearRect(0, 0, w, h); x.fillStyle = "#fff";
      for (const p of copos) {
        const dx = p.x - raton.x, dy = p.y - raton.y, d = Math.hypot(dx, dy);
        if (d < 90 && d > 0) { p.vx += dx / d * .5; p.vy += dy / d * .5; }
        p.vx *= .95; p.vy *= .95;
        p.x += p.vx + Math.sin((p.y + p.r * 40) / 60) * .35; p.y += p.vy + .3 + p.r * .28;
        if (p.y > h + 4) { p.y = -4; p.x = Math.random() * w; p.extra = false; }
        x.globalAlpha = .35 + p.r / 6; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.3); x.fill();
      }
      if (visible) raf = requestAnimationFrame(pintar);
    };
    medir(); pintar();
    const ver = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) pintar(); });
    ver.observe(c);
    addEventListener("resize", medir); zona.addEventListener("pointermove", mover); zona.addEventListener("pointerdown", tocar);
    return () => { visible = false; cancelAnimationFrame(raf); ver.disconnect(); removeEventListener("resize", medir); zona.removeEventListener("pointermove", mover); zona.removeEventListener("pointerdown", tocar); };
  }, []);
  return <canvas ref={ref} className="nieve" aria-hidden="true" />;
}

const COLORES = ["#ff4b3e", "#ffd23f", "#37c871", "#3fa9ff"];
export function Luces() {
  const [apagadas, setApagadas] = useState({});
  return (
    <div className="luces" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => <span key={i} className={apagadas[i] ? "off" : ""} style={{ "--c": COLORES[i % 4], animationDelay: `${(i % 7) * .35}s` }} onPointerEnter={() => setApagadas(a => ({ ...a, [i]: !a[i] }))} />)}
    </div>
  );
}

export const Gorro = () => (
  <svg className="gorro" viewBox="0 0 220 170" aria-hidden="true">
    <path d="M30 128C45 70 80 22 125 18c34-3 52 22 66 70l-20 6c-10-24-18-34-30-36 8 22 20 46 28 70z" fill="#d6201f" />
    <path d="M125 18c34-3 52 22 66 70l-20 6c-6-30-22-58-46-76z" fill="#a91514" />
    <rect x="14" y="116" width="184" height="36" rx="18" fill="#fff" />
    <circle cx="186" cy="100" r="22" fill="#fff" />
  </svg>
);
