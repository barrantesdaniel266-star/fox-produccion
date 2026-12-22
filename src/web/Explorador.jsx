import React, { useState } from "react";
import { FAMILIAS, FOTOS_CABLE, familiaDe } from "./familias.js";
import { ficha } from "./catalogo.js";
import Configurador from "./Configurador.jsx";
import MiTerreno from "./MiTerreno.jsx";

// Calculadora de pedido para lo que se vende por cantidad.
function Medida({ t, onAgregar, onChat }) {
  const [f, setF] = useState({ cant: "", detalle: "", foto: 0 });
  const set = k => e => setF(x => ({ ...x, [k]: e.target.value }));
  const cable = t.calc === "cable";
  const unidad = cable ? "metros" : t.unidad;
  const foto = cable ? `/web/img/cat/${FOTOS_CABLE[f.foto]}.jpg` : t.foto;
  const nombre = cable ? `Cable de la foto ${f.foto + 1}` : t.n;
  const texto = [nombre, cable && `  - Foto: ${window.location.origin}${foto}`, `  - Cantidad: ${f.cant || "por definir"}${f.cant ? ` ${unidad}` : ""}`, f.detalle && `  - Referencia o medida: ${f.detalle}`].filter(Boolean).join("\n");
  return (
    <div className="medida">
      {foto ? <img src={foto} alt={nombre} width="1200" height="900" loading="lazy" /> : <div className="sin-foto" role="img" aria-label={t.n} />}
      <div className="conf-form">
        {cable && <div className="fotos-cable" role="group" aria-label="Elige el cable">{FOTOS_CABLE.map((n, i) => <button type="button" key={n} className={i === f.foto ? "on" : ""} aria-pressed={i === f.foto} aria-label={`Foto ${i + 1}`} onClick={() => setF(x => ({ ...x, foto: i }))}><img src={`/web/img/cat/${n}.jpg`} alt="" width="120" height="90" loading="lazy" /></button>)}</div>}
        <label className="campo">Cantidad ({unidad})<input className="inp" inputMode="decimal" value={f.cant} onChange={set("cant")} /></label>
        <label className="campo">{cable ? "Calibre o referencia (si la conoces)" : "Medida o referencia (si la conoces)"}<input className="inp" value={f.detalle} onChange={set("detalle")} /></label>
        <button className="btn red" onClick={() => onAgregar(texto, nombre)}>Agregar a mi cotización</button>
        <button className="btn line" onClick={() => onChat(`Quiero cotizar:\n${texto}`)}>Preguntar a un asesor</button>
      </div>
    </div>
  );
}

export default function Explorador({ sel, setSel, productos, tarjeta, buscar, onAgregar, onChat, errCat, cargando }) {
  const [q, setQ] = useState("");
  const [calcular, setCalcular] = useState(false);
  const [fil, setFil] = useState({});
  const [todos, setTodos] = useState(false);
  const f = FAMILIAS.find(x => x.k === sel.f) || FAMILIAS[0];
  const t = f.tipos.find(x => x.id === sel.t) || f.tipos[0];
  const stock = productos.filter(p => (t.cats.includes(p.categoria) || (t.id === "accesorios" && familiaDe(p.categoria) === "otros"))
    && (!t.re || t.re.test(p.nombre)) && (!t.no || !t.no.test(p.nombre)));
  const hallados = q.trim() ? buscar(q) : [];
  const elegir = (fk, tid) => { setSel({ f: fk, t: tid }); setCalcular(false); setQ(""); setFil({}); setTodos(false); };
  // Filtros según las medidas que traen las referencias de este producto
  const grupos = ["Calibre", "Hueco", "Altura", "Diámetro", "Largo", "Color"].map(k => [k, [...new Set(stock.map(p => Object.fromEntries(ficha(p))[k]).filter(Boolean))].sort((a, b) => parseFloat(a) - parseFloat(b) || a.localeCompare(b))]).filter(g => g[1].length > 1);
  const vistos = stock.filter(p => { const d = Object.fromEntries(ficha(p)); return Object.entries(fil).every(([k, v]) => !v || d[k] === v); });
  const verCalc = calcular || sel.calc;
  const calculadora = t.calc === "cerca" ? <Configurador onAgregar={onAgregar} onChat={onChat} />
    : t.calc === "pvc" ? <MiTerreno onAgregar={onAgregar} onChat={onChat} />
      : <Medida key={t.id} t={t} onAgregar={onAgregar} onChat={onChat} />;
  return (
    <section className="sec oscura" id="productos">
      <div className="wrap">
        <div className="ex-cab">
          <h2 className="h2">Busca tu producto</h2>
          <input className="inp" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Escribe: malla cal 12,5 · tubo 2 · púas · gavión" aria-label="Buscar productos" autoComplete="off" />
        </div>
        <div className="sugeridas">{["malla cal 12,5", "malla importada", "tubo cal 16", "poste", "púas", "concertina", "gavión", "PVC verde"].map(x => <button key={x} className={q === x ? "on" : ""} onClick={() => setQ(q === x ? "" : x)}>{x}</button>)}</div>
        {q.trim() ? (
          <div aria-live="polite">
            <p className="lead">{hallados.length} resultado{hallados.length === 1 ? "" : "s"} para «{q.trim()}»</p>
            <div className="pgrid">{hallados.slice(0, 48).map(tarjeta)}</div>
            {!hallados.length && <p className="estado">No encontramos esa referencia. <button className="cu-link" onClick={() => onChat(`Busco: ${q}`)}>Pregúntale a un asesor</button></p>}
          </div>
        ) : (<>
          <div className="cats">
            {FAMILIAS.map(x => (
              <button key={x.k} className={"cat" + (x.k === f.k ? " on" : "")} aria-pressed={x.k === f.k} onClick={() => elegir(x.k, x.tipos[0].id)}>
                {x.foto ? <img src={x.foto} alt="" width="1200" height="900" loading="lazy" /> : <span className="sin-foto" />}
                <h3>{x.n}</h3>
              </button>
            ))}
          </div>
          <p className="ex-intro">{f.intro}</p>
          <div className="tipos" role="group" aria-label={`Productos de ${f.n}`}>
            {f.tipos.map(x => <button key={x.id} className={x.id === t.id ? "on" : ""} aria-pressed={x.id === t.id} onClick={() => elegir(f.k, x.id)}>{x.n}</button>)}
          </div>
          <div className="detalle">
            <h3>{t.n}</h3>
            <dl>{t.datos.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
            <button className="btn claro" onClick={() => { setCalcular(!verCalc); if (sel.calc) setSel({ f: f.k, t: t.id }); }} aria-expanded={verCalc}>{verCalc ? "Ocultar calculadora" : "Calcular mi medida"}</button>
            {(verCalc || (!stock.length && !cargando)) && calculadora}
            {stock.length > 0 && (<>
              <p className="estado si" aria-live="polite">{vistos.length} referencia{vistos.length === 1 ? "" : "s"}. Toca una para ver su ficha.</p>
              {grupos.map(([k, ops]) => <div key={k} className="filtro" role="group" aria-label={k}><span>{k}</span>{ops.map(o => <button key={o} className={fil[k] === o ? "on" : ""} aria-pressed={fil[k] === o} onClick={() => setFil(x => ({ ...x, [k]: x[k] === o ? "" : o }))}>{o}</button>)}</div>)}
              <div className="pgrid">{vistos.slice(0, todos ? 200 : 8).map(tarjeta)}</div>
              {!todos && vistos.length > 8 && <button className="btn claro" onClick={() => setTodos(true)}>Ver las {vistos.length} referencias</button>}
            </>)}
            {errCat && <p className="estado">{errCat}</p>}
          </div>
        </>)}
      </div>
    </section>
  );
}
