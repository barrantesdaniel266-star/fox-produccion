import React, { useState } from "react";
import { FAMILIAS, FOTOS_CABLE, familiaDe } from "./familias.js";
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
  const f = FAMILIAS.find(x => x.k === sel.f) || FAMILIAS[0];
  const t = f.tipos.find(x => x.id === sel.t) || f.tipos[0];
  const stock = productos.filter(p => (t.cats.includes(p.categoria) || (t.id === "accesorios" && familiaDe(p.categoria) === "otros"))
    && (!t.re || t.re.test(p.nombre)) && (!t.no || !t.no.test(p.nombre)));
  const hallados = q.trim() ? buscar(q) : [];
  const elegir = (fk, tid) => { setSel({ f: fk, t: tid }); setCalcular(false); setQ(""); };
  const calculadora = t.calc === "cerca" ? <Configurador onAgregar={onAgregar} onChat={onChat} />
    : t.calc === "pvc" ? <MiTerreno onAgregar={onAgregar} onChat={onChat} />
      : <Medida key={t.id} t={t} onAgregar={onAgregar} onChat={onChat} />;
  return (
    <section className="sec oscura" id="productos">
      <div className="wrap">
        <div className="ex-cab">
          <h2 className="h2">Productos</h2>
          <input className="inp" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar en existencias: producto, calibre, medida…" aria-label="Buscar en existencias" autoComplete="off" />
        </div>
        {q.trim() ? (
          <div aria-live="polite">
            <p className="lead">{hallados.length} resultado{hallados.length === 1 ? "" : "s"} para «{q.trim()}»</p>
            <div className="pgrid">{hallados.slice(0, 24).map(tarjeta)}</div>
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
            {cargando ? <p className="estado">Consultando existencias…</p> : stock.length > 0 ? (<>
              <p className="estado si">En existencia: {stock.length}</p>
              <div className="pgrid">{stock.slice(0, 12).map(tarjeta)}</div>
              <button className="btn claro" onClick={() => setCalcular(c => !c)} aria-expanded={calcular}>{calcular ? "Ocultar calculadora" : "¿Otra medida? Calcular"}</button>
            </>) : (
              <p className="estado">{errCat || "Sin existencias publicadas. Calcula lo que necesitas y te confirmamos precio y entrega."}</p>
            )}
            {!cargando && (stock.length === 0 || calcular) && calculadora}
          </div>
        </>)}
      </div>
    </section>
  );
}
