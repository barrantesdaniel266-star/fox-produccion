import React, { useState } from "react";
import { FAMILIAS, HUECOS } from "./familias.js";
import FondoMalla from "./FondoMalla.jsx";

export function Portada({ titulo, texto, onArmar, onVer, waHref }) {
  return (
    <section className="hero" id="inicio">
      <FondoMalla />
      <div className="wrap">
        <div className="hero-txt">
          <h1>{titulo}</h1>
          <p>{texto}</p>
          <div className="ctas">
            <button className="btn red" onClick={onArmar}>Armar mi cerca</button>
            <button className="btn claro" onClick={onVer}>Ver productos</button>
            {waHref && <a className="btn claro" href={waHref} target="_blank" rel="noreferrer">WhatsApp</a>}
          </div>
        </div>
        <div className="hero-fotos">
          <img className="a" src="/web/img/operario.jpg" alt="Operario de Fox tejiendo malla eslabonada" width="1200" height="1800" fetchpriority="high" />
          <img className="b" src="/web/img/hero-rollos.jpg" alt="Rollos de malla listos en la bodega" width="2200" height="1467" />
          <img className="c" src="/web/img/tubos.jpg" alt="Tubería galvanizada en inventario" width="1400" height="933" />
        </div>
      </div>
      <nav className="hero-fam wrap" aria-label="Familias de productos">
        {FAMILIAS.map(f => <a key={f.k} href={`#fam-${f.k}`}><b>{f.n}</b><span>{f.tipos.map(t => t.n.replace(/^Malla /, "").replace(/ (galvanizados|de triple torsión)$/, "")).join(", ")}</span></a>)}
      </nav>
    </section>
  );
}

export function Familias({ conteo, onVer, onCotizar, onArmar, onPVC }) {
  return (
    <section className="sec oscura" id="productos">
      <FondoMalla />
      <div className="wrap">
        <h2 className="h2">Productos</h2>
        <p className="lead">Todo lo que manejamos, por familias. Cada producto aparece una sola vez.</p>
        {FAMILIAS.map(f => (
          <article className="fam" id={`fam-${f.k}`} key={f.k}>
            <header><h3>{f.n}</h3><p>{f.intro}</p></header>
            <ul className={f.tipos.length === 1 ? "uno" : ""}>
              {f.tipos.map(t => {
                const n = t.cats.reduce((s, c) => s + (conteo[c] || 0), 0);
                return (
                  <li key={t.n}>
                    <img src={t.foto} alt={t.n} width="1200" height="900" loading="lazy" decoding="async" />
                    <div>
                      <h4>{t.n}</h4>
                      <dl>{t.datos.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
                      <div className="fam-acts">
                        {t.armar && <button className="btn red sm" onClick={onArmar}>Armar mi cerca</button>}
                        {t.pvc && <button className="btn red sm" onClick={onPVC}>Verla en mi terreno</button>}
                        {n > 0 && <button className="btn dark sm" onClick={() => onVer(f.k, t)}>Ver {n} disponible{n > 1 ? "s" : ""}</button>}
                        <button className="btn line sm" onClick={() => onCotizar(t.n)}>Cotizar</button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

// Rombos dibujados en proporción real entre sí (1" = 26 px).
const tam = h => h.replace('"', "").split(" ").reduce((s, p) => s + (p.includes("/") ? p.split("/")[0] / p.split("/")[1] : +p), 0) * 26;

export function Guia() {
  const [h, setH] = useState('2"');
  const r = tam(h);
  return (
    <section className="sec gray" id="guia">
      <div className="wrap">
        <h2 className="h2">Cómo elegir tu malla</h2>
        <p className="lead">Tres decisiones: el hueco, el calibre y el acabado.</p>
        <div className="guia">
          <div>
            <h3>Hueco</h3>
            <p>Es el tamaño del rombo. Entre más pequeño, más cerrada queda la malla y más alambre lleva cada metro.</p>
            <div className="chips">{HUECOS.map(x => <button key={x} className={x === h ? "on" : ""} aria-pressed={x === h} onClick={() => setH(x)}>{x}</button>)}</div>
            <svg viewBox="0 0 320 160" role="img" aria-label={`Muestra del rombo de ${h}`}>
              <defs><pattern id="fx-guia" width={r} height={r} patternUnits="userSpaceOnUse"><path d={`M0 ${r / 2}L${r / 2} 0L${r} ${r / 2}L${r / 2} ${r}Z`} fill="none" stroke="#231f20" strokeWidth="2.5" /></pattern></defs>
              <rect width="320" height="160" fill="url(#fx-guia)" />
            </svg>
          </div>
          <div>
            <h3>Calibre</h3>
            <p>Es el grosor del alambre. El número funciona al revés: un calibre 8 es más grueso que un calibre 14.</p>
            <ul className="cal">{[["8", 9], ["10.5", 6.5], ["12.5", 4.5], ["14", 3], ["16", 2]].map(([n, g]) => <li key={n}><span>Calibre {n}</span><i style={{ height: g }} /></li>)}</ul>
            <p className="chico">Grosores ilustrativos.</p>
          </div>
          <div>
            <h3>Acabado</h3>
            <p><b>Galvanizada:</b> alambre con recubrimiento de zinc, color metálico.</p>
            <img src="/web/img/malla.jpg" alt="Malla galvanizada vista de cerca" width="1400" height="933" loading="lazy" />
            <p><b>Recubierta en PVC:</b> suma una capa plástica de color sobre el alambre. Verde, negro, blanco o gris.</p>
            <img src="/web/img/rollos-pvc.jpg" alt="Rollos de malla recubierta en PVC verde" width="1400" height="933" loading="lazy" />
          </div>
        </div>
      </div>
    </section>
  );
}

const FOTOS = [
  ["tejido", 1400, 1114, "Tejido de la malla en máquina"],
  ["produccion", 1600, 1067, "La malla sale de la máquina y se enrolla"],
  ["hero-rollos", 2200, 1467, "Rollos galvanizados y en PVC en bodega"],
  ["tubos", 1400, 933, "Tubería galvanizada en atados"],
];

export function Fabrica({ texto }) {
  return (
    <section className="sec oscura" id="nosotros">
      <FondoMalla />
      <div className="wrap">
        <h2 className="h2">Así se ve nuestra planta</h2>
        <p className="lead">{texto}</p>
        <div className="galeria">
          {FOTOS.map(([f, w, h, t]) => <figure key={f}><img src={`/web/img/${f}.jpg`} alt={t} width={w} height={h} loading="lazy" decoding="async" /><figcaption>{t}</figcaption></figure>)}
        </div>
      </div>
    </section>
  );
}
