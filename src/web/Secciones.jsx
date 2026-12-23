import React, { useEffect, useRef, useState } from "react";
import { reducido } from "./motion.jsx";
import { ES_NAVIDAD, Nieve, Gorro } from "./Navidad.jsx";

// Portada: bloque rojo de marca con el titular y, al lado, la foto de la planta.
export function Portada({ titulo, texto, onArmar, onVer }) {
  return (
    <section className="hero" id="inicio">
      {ES_NAVIDAD && <Nieve />}
      <div className="hero-txt">
        <h1>{titulo}</h1>
        <p>{texto}</p>
        <div className="ctas">
          <button type="button" className="btn blanco" onClick={onVer}>Ver productos</button>
          <button type="button" className="btn claro" onClick={onArmar}>Calcular mi cerca</button>
        </div>
      </div>
      <img className="hero-foto" src="/web/img/cat/planta-maquina.jpg" alt="Operario tejiendo malla eslabonada en la planta de Fox" width="1200" height="900" fetchpriority="high" />
    </section>
  );
}

// Logo 3D: se reproduce al entrar en pantalla y queda quieto; se repite al pasar el puntero o tocar.
export function Logo3D() {
  const v = useRef(null);
  const [quieto, setQuieto] = useState(false);
  const repetir = () => { const x = v.current; if (x && (x.ended || x.paused)) x.play().catch(() => setQuieto(true)); };
  useEffect(() => {
    if (reducido() || typeof IntersectionObserver === "undefined") { setQuieto(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); repetir(); } }, { threshold: 0.4 });
    io.observe(v.current);
    return () => io.disconnect();
  }, []);
  return (
    <div className="logo3d">
      <video ref={v} onPlay={() => setQuieto(false)} onEnded={() => setQuieto(true)} className="hero-logo" src="/web/logo-3d.mp4" poster="/web/logo-3d.jpg" width="720" height="720" preload="none" muted playsInline onPointerEnter={repetir} onClick={repetir} aria-label="Logo de Mallas y Alambres Fox en 3D" />
      {ES_NAVIDAD && quieto && <Gorro />}
    </div>
  );
}

const FOTOS = [
  ["planta-tejido", "La malla sale de la máquina"],
  ["planta-rollo", "Enrollado y amarre"],
  ["planta-maquina", "Tejido en planta"],
  ["planta-bodega", "Rollos galvanizados y en PVC en bodega"],
];

export function Fabrica({ texto }) {
  return (
    <section className="sec oscura" id="nosotros">
      <div className="wrap">
        <h2 className="h2">Así se ve nuestra planta</h2>
        <p className="lead">{texto}</p>
        <div className="galeria">
          {FOTOS.map(([f, t]) => <figure key={f}><img src={`/web/img/cat/${f}.jpg`} alt={t} width="1200" height="900" loading="lazy" decoding="async" /><figcaption>{t}</figcaption></figure>)}
        </div>
      </div>
    </section>
  );
}
