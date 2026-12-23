import React, { useRef, useState } from "react";
import FondoMalla from "./FondoMalla.jsx";
import { ES_NAVIDAD, Nieve, Gorro } from "./Navidad.jsx";

export function Portada({ titulo, texto, onArmar, onVer, waHref }) {
  const v = useRef(null);
  const [quieto, setQuieto] = useState(false);
  const repetir = () => { const x = v.current; if (x?.ended) x.play(); };
  return (
    <section className="hero" id="inicio">
      <FondoMalla />
      {ES_NAVIDAD && <Nieve />}
      <div className="wrap">
        <div className="hero-txt">
          <h1>{titulo}</h1>
          <p>{texto}</p>
          <div className="ctas">
            <button className="btn red" onClick={onVer}>Ver productos</button>
            <button className="btn claro" onClick={onArmar}>Calcular mi cerca</button>
            {waHref && <a className="btn claro" href={waHref} target="_blank" rel="noreferrer">WhatsApp</a>}
          </div>
        </div>
        {/* Logo 3D: se reproduce una vez y queda quieto; se repite al pasar el puntero o tocar. */}
        <div className="logo3d">
        <video ref={v} onPlay={() => setQuieto(false)} onEnded={() => setQuieto(true)} onSuspend={e => { if (e.target.paused) setQuieto(true); }} className="hero-logo" src="/web/logo-3d.mp4" poster="/web/logo-3d.jpg" width="720" height="720" autoPlay muted playsInline onPointerEnter={repetir} onClick={repetir} aria-label="Logo de Mallas y Alambres Fox en 3D" />
        {ES_NAVIDAD && quieto && <Gorro />}
        </div>
      </div>
    </section>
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
