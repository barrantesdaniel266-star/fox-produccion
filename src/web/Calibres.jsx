import React, { useState } from "react";
import { CALIBRES, HUECOS, MM } from "./familias.js";

const pulgadas = h => h.replace('"', "").split(" ").reduce((s, p) => s + (p.includes("/") ? p.split("/")[0] / p.split("/")[1] : +p), 0);
const PX = 2.2; // píxeles por milímetro en la muestra
const uso = c => +c <= 10 ? "Cerramientos industriales y zonas de alta exigencia." : +c <= 12.5 ? "Lotes, canchas, bodegas y conjuntos." : "Divisiones livianas, jardines y usos residenciales.";

export default function Calibres({ onCotizar }) {
  const [c, setC] = useState("12.5");
  const [h, setH] = useState('2"');
  const d = MM[c], a = pulgadas(h) * 25.4, r = a * Math.SQRT2 * PX;
  const peso = (2000 / a) * 0.00617 * d * d; // kg/m²: metros de alambre por m² × peso por metro
  const rombo = `M0 ${r / 2}L${r / 2} 0L${r} ${r / 2}L${r / 2} ${r}Z`;
  return (
    <section className="sec gray" id="calibres">
      <div className="wrap">
        <h2 className="h2">Calibres: cuál necesitas</h2>
        <p className="lead">El calibre es el grosor del alambre y funciona al revés: entre más bajo el número, más grueso.</p>
        <div className="calibres">
          <div className="cal-barras" role="group" aria-label="Calibre">
            {CALIBRES.map(x => (
              <button key={x} className={x === c ? "on" : ""} aria-pressed={x === c} onClick={() => setC(x)}>
                <span>{x}</span><i style={{ height: MM[x] * 4 }} /><small>{String(MM[x]).replace(".", ",")} mm</small>
              </button>
            ))}
          </div>
          <div className="cal-muestra">
            <svg viewBox="0 0 420 300" role="img" aria-label={`Malla calibre ${c} con hueco ${h}, a escala`}>
              <defs><pattern id="fx-cal" width={r} height={r} patternUnits="userSpaceOnUse">
                <path d={rombo} fill="none" stroke="#8d949c" strokeWidth={d * PX} />
                <path d={rombo} fill="none" stroke="#e9edf1" strokeWidth={d * PX * 0.35} />
              </pattern></defs>
              <rect width="420" height="300" fill="url(#fx-cal)" />
            </svg>
            <div>
              <h3>Calibre {c}</h3>
              <dl>
                <div><dt>Grosor del alambre</dt><dd>{String(d).replace(".", ",")} mm</dd></div>
                <div><dt>Peso teórico con hueco {h}</dt><dd>{peso.toFixed(1).replace(".", ",")} kg/m²</dd></div>
              </dl>
              <p>{uso(c)}</p>
              <fieldset className="ops"><legend>Hueco</legend><div>{HUECOS.map(x => <button type="button" key={x} className={x === h ? "on" : ""} aria-pressed={x === h} onClick={() => setH(x)}>{x}</button>)}</div></fieldset>
              <button className="btn red" onClick={() => onCotizar(`Quiero cotizar malla eslabonada calibre ${c}, hueco ${h}.`)}>Cotizar esta malla</button>
              <p className="chico">Valores de referencia (norma BWG). La recomendación de uso es orientativa; un asesor la confirma para tu proyecto.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
