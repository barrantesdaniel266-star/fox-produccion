import React, { useState } from "react";
import { HUECOS, CALIBRES, COLORES_PVC, ALTURAS, MM } from "./familias.js";

const SEP = 2.5; // separación entre postes usada para el estimado (m)
const PX = 100;  // píxeles por metro en el dibujo

// Dibujo a escala de la cerca: el rombo cambia con el hueco, el grosor con el calibre y el color con el acabado.
function Dibujo({ alto, hueco, calibre, color, puas, concertina }) {
  const h = alto * PX, piso = 330, y = piso - h, ancho = 2 * SEP * PX, x0 = 130;
  const pulg = hueco.replace('"', "").split(" ").reduce((s, p) => s + (p.includes("/") ? p.split("/")[0] / p.split("/")[1] : +p), 0);
  const r = pulg * 11; // rombo ampliado para que se distinga
  const g = Math.max(0.9, (18 - parseFloat(calibre)) * 0.28);
  const postes = [0, 1, 2].map(i => x0 + i * SEP * PX);
  return (
    <svg viewBox="0 0 660 360" role="img" aria-label={`Vista de una cerca de ${alto} metros de alto con malla de hueco ${hueco}, al lado de una persona de 1,70 metros`}>
      <defs>
        <pattern id="fx-rombo" width={r} height={r} patternUnits="userSpaceOnUse" x={x0} y={y}>
          <path d={`M0 ${r / 2}L${r / 2} 0L${r} ${r / 2}L${r / 2} ${r}Z`} fill="none" stroke={color} strokeWidth={g} />
        </pattern>
      </defs>
      <g className="persona" transform={`translate(62 ${piso - 170})`}>
        <circle cx="0" cy="14" r="14" />
        <path d="M-20 34h40l6 66h-12l-3 70h-9l-2-56-2 56h-9l-3-70h-12z" />
      </g>
      <rect x={x0} y={y} width={ancho} height={h} fill="url(#fx-rombo)" />
      <path d={`M${x0} ${y}h${ancho}M${x0} ${piso - 4}h${ancho}`} stroke={color} strokeWidth={g + 1} />
      {postes.map(x => <rect key={x} className="poste" x={x - 4} y={y - 14} width="8" height={h + 14} rx="2" />)}
      {Array.from({ length: puas }, (_, i) => {
        const yy = y - 20 - i * 12;
        return <path key={i} className="pua" d={`M${x0} ${yy}h${ancho}` + Array.from({ length: 16 }, (_, k) => `M${x0 + 16 + k * 31} ${yy - 4}l8 8m0-8l-8 8`).join("")} />;
      })}
      {concertina && Array.from({ length: 22 }, (_, k) => <circle key={k} className="pua" cx={x0 + 14 + k * 22.4} cy={y - 24 - puas * 12} r="15" fill="none" />)}
      <path className="piso" d={`M20 ${piso}h620`} />
      <path className="cota" d={`M650 ${y}v${h}M644 ${y}h12M644 ${piso}h12`} />
      <text x="640" y={y - 6} textAnchor="end">{String(alto).replace(".", ",")} m</text>
    </svg>
  );
}

const Opciones = ({ titulo, valor, opciones, onChange }) => (
  <fieldset className="ops">
    <legend>{titulo}</legend>
    <div>{opciones.map(([v, t, c]) => (
      <button type="button" key={v} className={v === valor ? "on" : ""} aria-pressed={v === valor} onClick={() => onChange(v)}>
        {c && <i style={{ background: c }} />}{t}
      </button>
    ))}</div>
  </fieldset>
);

export default function Configurador({ onAgregar, onChat }) {
  const [c, setC] = useState({ largo: "40", alto: "2", hueco: '2"', calibre: "12.5", acabado: "Galvanizada", puas: "0", concertina: "No" });
  const set = k => v => setC(x => ({ ...x, [k]: v }));
  const L = Math.max(0, parseFloat(c.largo) || 0), H = parseFloat(c.alto);
  const pvc = c.acabado !== "Galvanizada";
  const color = pvc ? COLORES_PVC.find(x => x[0] === c.acabado)[1] : "#c9ced4";
  const area = +(L * H).toFixed(1), postes = L ? Math.ceil(L / SEP) + 1 : 0, puas = +c.puas, conc = c.concertina === "Sí";
  const nombre = `Cerca de ${L} m × ${c.alto} m, malla eslabonada ${pvc ? `recubierta en PVC ${c.acabado.toLowerCase()}` : "galvanizada"}, hueco ${c.hueco}, calibre ${c.calibre}`;
  const lista = [
    ["Malla", `${area} m²`],
    ["Postes (cada 2,5 m)", `${postes} un`],
    ...(puas ? [[`Alambre de púas, ${puas} ${puas > 1 ? "hilos" : "hilo"}`, `${+(L * puas).toFixed(1)} m`]] : []),
    ...(conc ? [["Concertina", `${L} m`]] : []),
  ];
  const texto = `${nombre}\n${lista.map(([a, b]) => `  - ${a}: ${b}`).join("\n")}`;
  return (
    <div className="conf">
      <div className="conf-vista">
        <Dibujo alto={H} hueco={c.hueco} calibre={c.calibre} color={color} puas={puas} concertina={conc} />
        <dl>{lista.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        <div className="conf-acts">
          <button className="btn red" disabled={!L} onClick={() => onAgregar(texto, nombre)}>Agregar a mi cotización</button>
          <button className="btn claro" disabled={!L} onClick={() => onChat(`Quiero cotizar:\n${texto}`)}>Preguntar a un asesor</button>
        </div>
        <p className="nota">Estimado de materiales. Un asesor ajusta esquinas, puertas y terreno, y confirma el precio.</p>
      </div>
      <div className="conf-form">
        <div className="conf-medidas">
          <label>Metros a cercar<input className="inp" inputMode="decimal" value={c.largo} onChange={e => set("largo")(e.target.value.replace(",", ".").replace(/[^\d.]/g, ""))} /></label>
          <label>Altura<select className="inp" value={c.alto} onChange={e => set("alto")(e.target.value)}>{ALTURAS.map(a => <option key={a} value={a}>{a} m</option>)}</select></label>
          <label>Calibre<select className="inp" value={c.calibre} onChange={e => set("calibre")(e.target.value)}>{CALIBRES.map(a => <option key={a} value={a}>{a} ({String(MM[a]).replace(".", ",")} mm)</option>)}</select></label>
        </div>
        <Opciones titulo="Acabado" valor={c.acabado} onChange={set("acabado")} opciones={[["Galvanizada", "Galvanizada", "#c9ced4"], ...COLORES_PVC.map(([n, h]) => [n, `PVC ${n.toLowerCase()}`, h])]} />
        <Opciones titulo="Hueco del rombo" valor={c.hueco} onChange={set("hueco")} opciones={HUECOS.map(h => [h, h])} />
        <Opciones titulo="Hilos de púas arriba" valor={c.puas} onChange={set("puas")} opciones={[["0", "Sin púas"], ["1", "1"], ["2", "2"], ["3", "3"]]} />
        <Opciones titulo="Concertina arriba" valor={c.concertina} onChange={set("concertina")} opciones={[["No", "No"], ["Sí", "Sí"]]} />
      </div>
    </div>
  );
}
