import React, { useRef, useState } from "react";
import { HUECOS, COLORES_PVC } from "./familias.js";

// El visitante pone una foto de su terreno, arrastra las 4 esquinas y ve la malla en el color que quiera.
// La foto se queda en su teléfono: nunca se sube.
const W = 800, H = 500;
const INICIO = [[90, 200], [710, 170], [730, 430], [70, 450]]; // sup. izq, sup. der, inf. der, inf. izq

export default function MiTerreno({ onAgregar, onChat }) {
  const [p, setP] = useState(INICIO);
  const [color, setColor] = useState(COLORES_PVC[0][0]);
  const [foto, setFoto] = useState("");
  const [f, setF] = useState({ largo: "", alto: "", hueco: "", nota: "" });
  const svg = useRef(null), drag = useRef(null);
  const set = k => e => setF(x => ({ ...x, [k]: e.target.value }));
  const hex = COLORES_PVC.find(c => c[0] === color)?.[1] || "#c9ced4";

  const punto = (u, v) => [0, 1].map(i => p[0][i] * (1 - u) * (1 - v) + p[1][i] * u * (1 - v) + p[2][i] * u * v + p[3][i] * (1 - u) * v);
  // Rombos: líneas diagonales en coordenadas (u,v) de la cerca, así siguen la perspectiva.
  const ancho = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), altoPx = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]);
  const nv = 9, nu = Math.max(4, Math.min(60, Math.round(nv * ancho / Math.max(altoPx, 1))));
  let d = "";
  for (let k = -nv; k <= nu + nv; k++) for (const s of [1, -1]) {
    let prev = false;
    for (let j = 0; j <= nv; j++) {
      const u = (k + s * j) / nu;
      if (u < 0 || u > 1) { prev = false; continue; }
      const [x, y] = punto(u, j / nv);
      d += `${prev ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; prev = true;
    }
  }
  const postes = [0, .25, .5, .75, 1].map(u => [punto(u, -.04), punto(u, 1.02)]);

  const mover = e => {
    if (drag.current === null) return;
    const m = svg.current.getScreenCTM().inverse();
    const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    setP(x => x.map((v, i) => i === drag.current ? [Math.max(0, Math.min(W, q.x)), Math.max(0, Math.min(H, q.y))] : v));
  };
  const teclas = i => e => {
    const d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
    if (d) { e.preventDefault(); setP(x => x.map((v, k) => k === i ? [v[0] + d[0], v[1] + d[1]] : v)); }
  };
  const subir = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFoto(u => { if (u) URL.revokeObjectURL(u); return URL.createObjectURL(file); });
  };

  const nombre = `Malla eslabonada en PVC ${color.toLowerCase()} (a pedido)`;
  const texto = [nombre, f.largo && `  - Largo aproximado: ${f.largo} m`, f.alto && `  - Alto: ${f.alto} m`,
    `  - Hueco: ${f.hueco || "que me asesoren"}`, f.nota && `  - Nota: ${f.nota}`].filter(Boolean).join("\n");

  return (
    <div className="terreno">
      <div>
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Vista de malla en PVC ${color} sobre ${foto ? "tu foto" : "un terreno de ejemplo"}`}
          onPointerMove={mover} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
          {foto ? <image href={foto} width={W} height={H} preserveAspectRatio="xMidYMid slice" /> : (
            <>
              <rect width={W} height="300" fill="#b9cbd8" />
              <path d="M0 300Q200 250 420 292T800 270V300Z" fill="#7d9276" />
              <rect y="295" width={W} height="205" fill="#8d8168" />
            </>
          )}
          <path d={d} fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="4" transform="translate(2 3)" />
          <path d={d} fill="none" stroke={hex} strokeWidth="2.4" />
          <path d={`M${p[0]}L${p[1]}M${p[3]}L${p[2]}`} stroke={hex} strokeWidth="4" />
          {postes.map(([a, b], i) => <path key={i} d={`M${a}L${b}`} stroke={hex} strokeWidth="9" strokeLinecap="round" />)}
          {p.map(([x, y], i) => (
            <circle key={i} className="asa" cx={x} cy={y} r="17" tabIndex="0" role="button" aria-label={`Esquina ${i + 1}: arrastra o usa las flechas`}
              onKeyDown={teclas(i)} onPointerDown={e => { drag.current = i; svg.current.setPointerCapture(e.pointerId); }} />
          ))}
        </svg>
        <p className="nota">Arrastra los 4 puntos rojos hasta donde va tu cerca. La vista es ilustrativa. Tu foto no se sube a ningún lado.</p>
      </div>
      <div className="conf-form">
        <label className="btn dark subir">{foto ? "Cambiar foto" : "Subir foto de mi terreno"}<input type="file" accept="image/*" onChange={subir} /></label>
        <fieldset className="ops"><legend>Color del PVC</legend><div>{COLORES_PVC.map(([n, h]) => (
          <button type="button" key={n} className={n === color ? "on" : ""} aria-pressed={n === color} onClick={() => setColor(n)}><i style={{ background: h }} />{n}</button>
        ))}</div></fieldset>
        <p className="chico">Los datos siguientes son opcionales. Llena lo que sepas.</p>
        <div className="conf-medidas">
          <label>Largo (m)<input className="inp" inputMode="decimal" value={f.largo} onChange={set("largo")} /></label>
          <label>Alto (m)<input className="inp" inputMode="decimal" value={f.alto} onChange={set("alto")} /></label>
          <label>Hueco<select className="inp" value={f.hueco} onChange={set("hueco")}><option value="">No sé</option>{HUECOS.map(h => <option key={h}>{h}</option>)}</select></label>
        </div>
        <label className="campo">Cuéntanos qué necesitas<textarea className="inp" rows="3" value={f.nota} onChange={set("nota")} /></label>
        <button className="btn red" onClick={() => onAgregar(texto, nombre)}>Agregar a mi cotización</button>
        <button className="btn line" onClick={() => onChat(`Quiero cotizar:\n${texto}`)}>Preguntar a un asesor</button>
      </div>
    </div>
  );
}
