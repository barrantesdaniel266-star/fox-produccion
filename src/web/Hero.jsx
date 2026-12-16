import React, { useState, useEffect } from "react";
import { reducido } from "./motion.jsx";

// Portada con escenas: cada una con su foto real, su mensaje y su acceso directo.
// La barra de cada pestaña marca el tiempo de la escena y pasa a la siguiente al terminar; se pausa con cursor/foco o con la pestaña oculta.
export const MS_ESCENA = 7000;

export default function Hero({ escenas, onVer, onChat, extra }) {
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [oculto, setOculto] = useState(false);
  const [manual, setManual] = useState(false);   // pausa pedida con el botón (el carrusel avanza solo más de 5 s)
  const auto = !reducido();
  const n = escenas.length;
  useEffect(() => {
    const f = () => setOculto(document.hidden);
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);
  const e = escenas[i];
  const teclas = ev => {
    if (ev.key === "ArrowRight") { ev.preventDefault(); setI(x => (x + 1) % n); }
    if (ev.key === "ArrowLeft") { ev.preventDefault(); setI(x => (x + n - 1) % n); }
  };
  return (
    <section id="inicio" className={"hx" + (manual ? " pausado" : "")} aria-roledescription="carrusel" aria-label="Qué hacemos"
      onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}
      onFocus={() => setPausa(true)} onBlur={ev => { if (!ev.currentTarget.contains(ev.relatedTarget)) setPausa(false); }}>
      <div className="hx-fondo" aria-hidden="true">
        {escenas.map((s, k) => (
          <img key={s.k} className={k === i ? "hx-img on" : "hx-img"} src={s.foto} alt="" width={s.w || 1600} height={s.h || 1067}
            fetchpriority={k === 0 ? "high" : undefined} loading={k === 0 ? "eager" : "lazy"} decoding="async" />
        ))}
        <div className="hx-vel" />
      </div>
      <div className="wrap hx-in">
        <div className="hx-txt" key={e.k} role="group" aria-roledescription="diapositiva" aria-label={`${i + 1} de ${n}`}>
          {i === 0 ? <h1>{e.titulo}</h1> : <p className="hx-h" role="heading" aria-level={2}>{e.titulo}</p>}
          <p className="sub">{e.texto}</p>
          <div className="ctas">
            <button type="button" className="btn red" onClick={() => onVer(e)}>{e.cta}</button>
            <button type="button" className="btn claro" onClick={onChat}>Hablar con un asesor</button>
          </div>
        </div>
        {extra}
      </div>
      <div className="wrap hx-ctrl">
        <div className="hx-tabs" role="tablist" aria-label="Escenas de la portada" onKeyDown={teclas}>
          {escenas.map((s, k) => (
            <button key={s.k} type="button" role="tab" aria-selected={k === i} tabIndex={k === i ? 0 : -1} className={k === i ? "hx-tab on" : "hx-tab"} onClick={() => setI(k)}>
              <span className="hx-barra"><i style={auto && k === i ? { animationDuration: MS_ESCENA + "ms", animationPlayState: pausa || oculto || manual ? "paused" : "running" } : undefined}
                onAnimationEnd={k === i && auto ? () => setI(x => (x + 1) % n) : undefined} /></span>
              <span className="hx-lab">{s.corto}</span>
            </button>
          ))}
        </div>
        {auto && <button type="button" className="hx-pausa" aria-pressed={manual} onClick={() => setManual(m => !m)}>{manual ? "Reanudar" : "Pausar"}<span className="sr"> el cambio automático de escenas</span></button>}
      </div>
      <div className="band" />
    </section>
  );
}
