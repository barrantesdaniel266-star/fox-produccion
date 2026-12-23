// Tablero de indicadores de Fox, con los datos que ya carga el sistema (órdenes, remisiones, inventario, movimientos, chat web).
// Cada rol ve solo lo que le corresponde, igual que en el resto del sistema:
//   gerencia  → todo
//   vendedora → SUS ventas, cotizaciones y cartera; producción, inventario y chat web
//   logistica → producción, movimientos e inventario (sin dinero)
//   viewer    → pantalla general en unidades (sin dinero)
// Las funciones del sistema llegan por la prop `H` (así este archivo no importa de App.jsx y no hay ciclos).
import React, { useState, useMemo } from "react";
import { ventasDeOrdenes } from "./ventasOrdenes.js";

const DIA = 864e5;
const C = { marca: "#E8262A", texto: "#1a1a1a", sec: "#64748b", borde: "#e2e8f0", fondo: "#fff", suave: "#f1f5f9", rejilla: "#eef1f5", alerta: "#b91c1c" };
const PERIODOS = [["7 días", 7], ["30 días", 30], ["90 días", 90], ["12 meses", 365], ["Todo", 0]];
const num = n => Math.round(Number(n) || 0).toLocaleString("es-CO");
const corto = n => { const v = Math.abs(n); return v >= 1e9 ? (n / 1e9).toFixed(1).replace(".", ",") + " mil M" : v >= 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " M" : v >= 1e3 ? Math.round(n / 1e3) + " mil" : String(Math.round(n)); };
const pesosCorto = n => "$ " + corto(n);
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0) + "%";
const dec = n => n.toFixed(1).replace(".", ",");
// Fecha de un documento en milisegundos. Acepta número (ms o segundos), texto (ISO o numérico) y Timestamp de Firestore,
// para que ninguna venta quede fuera del tablero por tener la fecha guardada en otro formato.
const msDe = v => {
  if (v == null || v === "") return 0;
  if (typeof v === "number") return v > 0 && v < 1e11 ? v * 1000 : v;
  if (typeof v.toMillis === "function") return v.toMillis();
  if (typeof v.seconds === "number") return v.seconds * 1000;
  if (typeof v === "string") { const n = Number(v); return Number.isFinite(n) ? msDe(n) : (Date.parse(v) || 0); }
  return 0;
};
const tsDe = d => msDe(d.timestamp) || msDe(d.ts) || msDe(d.createdAt) || msDe(d.fecha) || 0;
// Tipo del documento sin importar mayúsculas ni tildes ("Remisión", "remision"…)
const tipoDe = d => String(d.tipo || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
const esRemision = d => tipoDe(d) === "remision";
const esCotizacion = d => tipoDe(d) === "cotizacion";
const valorDoc = d => (d.total != null && d.total !== "" ? Number(d.total) : Number(d.subtotal)) || 0;

// Exporta una tabla para abrirla en Excel o Power BI
const csv = (nombre, cols, filas) => {
  const esc = v => { const t = String(v ?? ""); return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const txt = "﻿" + [cols, ...filas].map(f => f.map(esc).join(";")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([txt], { type: "text/csv;charset=utf-8" }));
  a.download = nombre + ".csv"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};

function Tile({ t, v, nota, alerta }) {
  return (
    <div style={{ background: C.fondo, border: `1px solid ${C.borde}`, borderRadius: 8, padding: "14px 16px", minWidth: 0, borderTop: `3px solid ${alerta ? C.alerta : C.texto}` }}>
      <div style={{ fontSize: 13, color: C.sec, fontWeight: 600 }}>{t}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: C.texto, margin: "4px 0 2px", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={String(v)}>{v}</div>
      {nota && <div style={{ fontSize: 12.5, color: alerta ? C.alerta : C.sec, fontWeight: alerta ? 700 : 400 }}>{nota}</div>}
    </div>
  );
}

const btnChico = { background: C.suave, border: `1px solid ${C.borde}`, borderRadius: 6, padding: "6px 12px", minHeight: 32, fontSize: 12.5, fontWeight: 700, color: C.texto, cursor: "pointer" };

function Panel({ t, sub, tabla, archivo, ancho = 1, children }) {
  const [verTabla, setVerTabla] = useState(false);
  return (
    <section style={{ background: C.fondo, border: `1px solid ${C.borde}`, borderRadius: 8, padding: 16, gridColumn: `span ${ancho}`, minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 10 }}>
        <div><h3 style={{ margin: 0, fontSize: 15.5, color: C.texto }}>{t}</h3>{sub && <div style={{ fontSize: 12.5, color: C.sec, marginTop: 2 }}>{sub}</div>}</div>
        {tabla && <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          <button onClick={() => setVerTabla(v => !v)} style={btnChico} aria-pressed={verTabla}>{verTabla ? "Ver gráfica" : "Ver tabla"}</button>
          <button onClick={() => csv(archivo || t, tabla.cols, tabla.filas)} style={btnChico} title="Descargar para Excel o Power BI">CSV</button>
        </div>}
      </div>
      {verTabla && tabla ? <Tabla {...tabla} /> : children}
    </section>
  );
}

const Vacio = ({ t = "Sin datos en este período." }) => <div style={{ padding: "24px 0", textAlign: "center", color: C.sec, fontSize: 13.5 }}>{t}</div>;

function Tabla({ cols, filas }) {
  if (!filas.length) return <Vacio />;
  return (
    <div style={{ maxHeight: 320, overflow: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead><tr>{cols.map((c, i) => <th key={c} style={{ textAlign: i ? "right" : "left", padding: "6px 8px", color: C.sec, borderBottom: `1px solid ${C.borde}`, position: "sticky", top: 0, background: C.fondo }}>{c}</th>)}</tr></thead>
        <tbody>{filas.map((f, k) => <tr key={k}>{f.map((v, i) => <td key={i} style={{ textAlign: i ? "right" : "left", padding: "5px 8px", borderBottom: `1px solid ${C.rejilla}`, fontVariantNumeric: "tabular-nums" }}>{typeof v === "number" ? num(v) : v}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

// Barras horizontales: una fila por categoría, valor en la punta, detalle al pasar el mouse
function Barras({ filas, fmt = num, max = 10, color }) {
  const [sobre, setSobre] = useState(-1);
  const vis = filas.slice(0, max);
  if (!vis.length) return <Vacio />;
  const tope = Math.max(...vis.map(f => f.v), 1);
  return (
    <div role="list">
      {vis.map((f, i) => (
        <div key={f.k} role="listitem" onMouseEnter={() => setSobre(i)} onMouseLeave={() => setSobre(-1)}
          title={f.det ? `${f.k}: ${fmt(f.v)} · ${f.det}` : `${f.k}: ${fmt(f.v)}`}
          style={{ display: "grid", gridTemplateColumns: "minmax(90px, 38%) 1fr", alignItems: "center", gap: 10, padding: "4px 6px", borderRadius: 6, background: sobre === i ? C.suave : "transparent" }}>
          <div style={{ fontSize: 13, color: C.texto, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.k}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <div style={{ height: 14, width: `${Math.max(2, (f.v / tope) * 78)}%`, background: f.color || color || C.marca, borderRadius: "0 3px 3px 0", flexShrink: 0 }} />
            <span style={{ fontSize: 12.5, color: C.texto, fontWeight: 700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmt(f.v)}{f.det && fmt === num ? <span style={{ color: C.sec, fontWeight: 500 }}> {f.det}</span> : null}</span>
          </div>
        </div>
      ))}
      {filas.length > max && <div style={{ fontSize: 12, color: C.sec, padding: "4px 6px" }}>y {filas.length - max} más en «Ver tabla»</div>}
    </div>
  );
}

// Columnas en el tiempo, con eje y detalle al pasar el mouse
function Columnas({ serie, fmt = num, fmtEje = corto, color = C.marca }) {
  const [sobre, setSobre] = useState(-1);
  if (!serie.length || serie.every(s => !s.v)) return <Vacio />;
  const W = 640, H = 220, izq = 52, abajo = 26, arriba = 12;
  const tope = Math.max(...serie.map(s => s.v), 1);
  const paso = Math.pow(10, Math.floor(Math.log10(tope)));
  const techo = Math.ceil(tope / paso) * paso;
  const ticks = [0, techo / 2, techo];
  const slot = (W - izq - 8) / serie.length;
  const bw = Math.max(3, Math.min(24, slot * 0.62));
  const y = v => arriba + (H - arriba - abajo) * (1 - v / techo);
  const cadaEt = Math.ceil(serie.length / 8);
  const s = sobre >= 0 ? serie[sobre] : null;
  return (
    <div style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Gráfica de columnas en el tiempo" onMouseLeave={() => setSobre(-1)}>
        {ticks.map(t => <g key={t}><line x1={izq} x2={W - 4} y1={y(t)} y2={y(t)} stroke={C.rejilla} strokeWidth="1" /><text x={izq - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill={C.sec}>{fmtEje(t)}</text></g>)}
        {serie.map((p, i) => {
          const x = izq + slot * i + (slot - bw) / 2, top = y(p.v), base = y(0), h = Math.max(0, base - top);
          return <g key={p.k}>
            <rect x={izq + slot * i} y={arriba} width={slot} height={H - arriba - abajo} fill={sobre === i ? C.suave : "transparent"} onMouseEnter={() => setSobre(i)} />
            {h > 0 && <rect x={x} y={top} width={bw} height={h} fill={color} pointerEvents="none" />}
            {i % cadaEt === 0 && <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill={C.sec}>{p.et}</text>}
          </g>;
        })}
      </svg>
      {s && <div style={{ position: "absolute", top: 0, left: `${Math.min(70, ((izq + slot * sobre) / W) * 100)}%`, background: C.texto, color: "#fff", borderRadius: 6, padding: "6px 10px", fontSize: 12.5, pointerEvents: "none", whiteSpace: "nowrap" }}>
        <b>{s.largo || s.et}</b><br />{fmt(s.v)}{s.det ? ` · ${s.det}` : ""}
      </div>}
    </div>
  );
}

// Agrupa por día, semana o mes según el largo del período
function cubetas(desde, hasta) {
  const dias = Math.ceil((hasta - desde) / DIA);
  const tipo = dias <= 31 ? "dia" : dias <= 120 ? "semana" : "mes";
  const out = [];
  const d0 = new Date(desde); d0.setHours(0, 0, 0, 0);
  if (tipo === "mes") d0.setDate(1);
  if (tipo === "semana") d0.setDate(d0.getDate() - ((d0.getDay() + 6) % 7));
  for (let d = new Date(d0); d.getTime() <= hasta;) {
    const ini = d.getTime();
    if (tipo === "dia") d.setDate(d.getDate() + 1); else if (tipo === "semana") d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + 1);
    const f = new Date(ini);
    const et = tipo === "mes" ? f.toLocaleDateString("es-CO", { month: "short", year: "2-digit" }) : f.toLocaleDateString("es-CO", { day: "numeric", month: "short" });
    out.push({ ini, fin: d.getTime(), et, largo: tipo === "semana" ? "Semana del " + et : et });
  }
  return out;
}

export default function Tablero({ user, orders = [], remisiones = [], inventario = [], movimientos = [], conversaciones = [], clientes = [], H }) {
  const { normalizeItems, deriveOrderStatus, cantItem, esStockCliente, invCat, cop, SEDES, MACHINES } = H;
  const rol = user.role;
  const isG = rol === "gerencia";
  const verDinero = isG || rol === "vendedora";
  const verWeb = verDinero;
  const [dias, setDias] = useState(365);   // 12 meses: las ventas se ven por mes desde que se entra
  const [sede, setSede] = useState("");

  // Inventario completo: lo cargado a mano más lo producido, neto de lo vendido desde stock
  const todo = useMemo(() => H.computeInventario(orders, remisiones, inventario).all, [orders, remisiones, inventario]);

  const ahora = Date.now();
  const desde = dias ? ahora - dias * DIA : Math.min(ahora - 30 * DIA, ...[...remisiones, ...orders].map(tsDe).filter(Boolean));
  const enPeriodo = t => t >= desde && t <= ahora;
  const sedeDe = d => (SEDES.includes(d.sede) ? d.sede : "Centro");
  const deSede = d => !sede || sedeDe(d) === sede;

  // Gerencia ve las ventas de todos; una vendedora, solo las suyas.
  // Ventas = remisiones + órdenes de producción de clientes que no salieron en una remisión.
  const mios = useMemo(() => {
    const todos = [...remisiones, ...ventasDeOrdenes(orders, remisiones, normalizeItems, H.labelProducto)];
    return rol !== "vendedora" ? todos : todos.filter(d => d.creadoPor === user.username || (d.atendioNombre || d.creadoPorNombre) === user.name);
  }, [orders, remisiones, rol, user.username, user.name]);

  // ── Ventas (remisiones y cotizaciones) ──
  const r = useMemo(() => {
    const ventas = mios.filter(d => esRemision(d) && enPeriodo(tsDe(d)) && deSede(d));
    const cots = mios.filter(d => esCotizacion(d) && enPeriodo(tsDe(d)) && deSede(d));
    const catDe = Object.fromEntries(inventario.map(p => [p.id, p.categoria || "Otros"]));
    const porProd = {}, porCat = {}, porVend = {};
    let total = 0, base = 0;
    ventas.forEach(d => {
      total += valorDoc(d); base += Number(d.base) || 0;
      const v = d.atendioNombre || d.creadoPorNombre || "Sin asignar";
      porVend[v] = porVend[v] || { v: 0, n: 0 }; porVend[v].v += valorDoc(d); porVend[v].n++;
      (d.items || []).forEach(i => {
        const q = Number(i.cantidad) || 0;
        const val = i.valorTotal != null ? Number(i.valorTotal) || 0 : q * (Number(i.valorUnit) || 0);
        const k = String(i.descripcion || "Sin descripción").slice(0, 56);
        porProd[k] = porProd[k] || { v: 0, u: 0 }; porProd[k].v += val; porProd[k].u += q;
        const cat = i.producto ? invCat(i.producto) : (catDe[i.productoId] || "Otros");
        porCat[cat] = (porCat[cat] || 0) + val;
      });
    });
    const serie = cubetas(desde, ahora).map(b => {
      const en = ventas.filter(d => tsDe(d) >= b.ini && tsDe(d) < b.fin);
      return { k: b.ini, et: b.et, largo: b.largo, v: en.reduce((a, d) => a + valorDoc(d), 0), n: en.length, det: `${en.length} venta${en.length === 1 ? "" : "s"}` };
    });
    const conCartera = mios.filter(d => esRemision(d) && Number(d.saldo) > 0 && deSede(d));
    const cartera = conCartera.reduce((a, d) => a + Number(d.saldo), 0);
    const carteraCli = {};
    conCartera.forEach(d => { const k = d.cliente?.nombre || "Sin nombre"; carteraCli[k] = (carteraCli[k] || 0) + Number(d.saldo); });
    // Diagnóstico: remisiones que existen pero no entran en el período, o sin fecha legible
    const todasRem = mios.filter(d => esRemision(d) && deSede(d));
    const sinFecha = todasRem.filter(d => !tsDe(d)).length;
    const ultimaRem = Math.max(0, ...todasRem.map(tsDe));
    const porMes = {};
    todasRem.forEach(d => { const t = tsDe(d); if (!t) return; const f = new Date(t), k = f.getFullYear() * 12 + f.getMonth(); porMes[k] = porMes[k] || { et: f.toLocaleDateString("es-CO", { month: "long", year: "numeric" }), n: 0, v: 0, s: 0 }; porMes[k].n++; if (d.sinPrecio) porMes[k].x = (porMes[k].x || 0) + 1; porMes[k].v += valorDoc(d); porMes[k].s += Number(d.saldo) || 0; });
    return {
      meses: Object.keys(porMes).sort((a, b) => b - a).map(k => porMes[k]),
      sinPrecio: ventas.filter(d => d.sinPrecio).length, conValor: ventas.filter(d => valorDoc(d) > 0).length,
      nRemTotal: todasRem.length, sinFecha, ultimaRem,
      ventas, cots, total, base, serie, cartera, nCartera: conCartera.length,
      cotConvertidas: cots.filter(d => d.convertidaA).length,
      prod: Object.entries(porProd).map(([k, x]) => ({ k, v: x.v, det: `${num(x.u)} vendidas` })).sort((a, b) => b.v - a.v),
      cat: Object.entries(porCat).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v),
      vend: Object.entries(porVend).map(([k, x]) => ({ k, v: x.v, det: `${x.n} venta${x.n === 1 ? "" : "s"}` })).sort((a, b) => b.v - a.v),
      carteraCli: Object.entries(carteraCli).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v),
    };
  }, [mios, inventario, desde, sede]);

  // ── Producción (órdenes por máquina) ──
  const pr = useMemo(() => {
    const lista = orders.filter(deSede);
    const info = lista.map(o => ({ o, items: normalizeItems(o), est: deriveOrderStatus(normalizeItems(o)) }));
    const abiertas = info.filter(x => x.est !== "completed");
    const enCola = abiertas.filter(x => x.est === "queue").length;
    const enMaquina = abiertas.filter(x => x.est === "active").length;
    const sinEntregar = info.filter(x => x.est === "completed" && x.o.estadoEntrega !== "entregado" && !esStockCliente(x.o.cliente)).length;
    const entregadas = lista.filter(o => o.estadoEntrega === "entregado" && enPeriodo(Number(o.fechaEntrega) || 0));
    const porMaquina = {}, porTipo = {};
    const tiempos = [];
    const terminadasEn = [];
    info.forEach(({ o, items, est }) => {
      items.forEach(it => {
        const t = Number(it.completedAt) || 0;
        if (it.status !== "completed" || !enPeriodo(t)) return;
        const m = MACHINES.find(x => x.id === it.machineId);
        const km = m ? `${m.label} (${m.sede})` : "Sin máquina";
        porMaquina[km] = (porMaquina[km] || 0) + 1;
        const kt = H.labelProducto(it.producto) || "Otro";
        porTipo[kt] = porTipo[kt] || { n: 0, q: 0, u: H.uCorta(it.producto) };
        porTipo[kt].n++; porTipo[kt].q += cantItem(it);
      });
      if (est === "completed") {
        const ultimo = Math.max(0, ...items.map(it => Number(it.completedAt) || 0));
        if (enPeriodo(ultimo)) { terminadasEn.push(ultimo); if (tsDe(o) && ultimo >= tsDe(o)) tiempos.push((ultimo - tsDe(o)) / DIA); }
      }
    });
    const serie = cubetas(desde, ahora).map(b => {
      const n = terminadasEn.filter(t => t >= b.ini && t < b.fin).length;
      return { k: b.ini, et: b.et, largo: b.largo, v: n, det: `${n} orden${n === 1 ? "" : "es"}` };
    });
    return {
      abiertas: abiertas.length, enCola, enMaquina, sinEntregar,
      atrasadas: abiertas.filter(x => ahora - tsDe(x.o) > 3 * DIA).length,
      entregadas: entregadas.length, terminadas: terminadasEn.length,
      promedio: tiempos.length ? tiempos.reduce((a, b) => a + b, 0) / tiempos.length : null,
      serie,
      estados: [{ k: "En cola", v: enCola }, { k: "En máquina", v: enMaquina }, { k: "Terminadas sin entregar", v: sinEntregar }],
      maquinas: Object.entries(porMaquina).map(([k, v]) => ({ k, v, det: "terminados" })).sort((a, b) => b.v - a.v),
      tipos: Object.entries(porTipo).map(([k, x]) => ({ k, v: x.n, det: `${num(x.q)} ${x.u}` })).sort((a, b) => b.v - a.v),
    };
  }, [orders, desde, sede]);

  // ── Movimientos entre sedes ──
  const mv = useMemo(() => {
    const lista = movimientos.filter(m => !sede || m.origen === sede || m.destino === sede);
    return {
      enCamino: lista.filter(m => m.estado === "enviado").length,
      discrepancias: lista.filter(m => m.estado === "discrepancia").length,
      periodo: lista.filter(m => enPeriodo(tsDe(m))).length,
    };
  }, [movimientos, desde, sede]);

  // ── Inventario (manual + lo producido, ya neto de ventas) ──
  const inv = useMemo(() => {
    const stockEn = p => sede ? Number(p.stock?.[sede]) || 0 : Object.values(p.stock || {}).reduce((a, b) => a + (Number(b) || 0), 0);
    const porCat = {};
    const bajos = [];
    let conStock = 0, agotados = 0;
    todo.forEach(p => {
      const s = stockEn(p);
      if (s > 0) conStock++; else if (!p.derivado) agotados++;
      const cat = (p.categoria || "Otros") + (p.unidad ? ` (${p.unidad})` : "");
      porCat[cat] = (porCat[cat] || 0) + s;
      const min = Number(p.minimo) || 0;
      if (!p.derivado && min > 0) {
        const bajo = sede ? s <= min : SEDES.some(x => (Number(p.stock?.[x]) || 0) <= min);
        if (bajo) bajos.push({ p, s, min });
      }
    });
    return {
      conStock, agotados, bajos: bajos.sort((a, b) => a.s - b.s),
      cat: Object.entries(porCat).map(([k, v]) => ({ k, v })).filter(x => x.v > 0).sort((a, b) => b.v - a.v),
    };
  }, [todo, sede]);

  // ── Chat web ──
  const web = useMemo(() => ({
    conv: conversaciones.filter(c => enPeriodo(tsDe(c))).length,
    sinLeer: conversaciones.filter(c => c.sinLeerStaff && c.estado !== "cerrada").length,
  }), [conversaciones, desde]);

  const nombrePeriodo = PERIODOS.find(p => p[1] === dias)?.[0] || "";
  const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12, marginBottom: 12 };
  const grid2 = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))", gap: 12, marginBottom: 12 };
  const h2 = { fontSize: 13, letterSpacing: ".04em", textTransform: "uppercase", color: C.sec, margin: "18px 0 8px", fontWeight: 800 };
  const subtitulo = isG ? "Ventas, cartera, producción, inventario y chat web" : rol === "vendedora" ? "Tus ventas y cartera, producción e inventario" : "Producción, movimientos e inventario";

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, color: C.texto }}>Tablero</h2>
          <div style={{ fontSize: 13, color: C.sec }}>{subtitulo}</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <div role="group" aria-label="Período" style={{ display: "flex", background: C.fondo, border: `1px solid ${C.borde}`, borderRadius: 8, padding: 3 }}>
            {PERIODOS.map(([t, d]) => <button key={t} onClick={() => setDias(d)} aria-pressed={dias === d}
              style={{ border: "none", borderRadius: 6, padding: "6px 12px", minHeight: 36, fontSize: 13, fontWeight: 700, cursor: "pointer", background: dias === d ? C.texto : "transparent", color: dias === d ? "#fff" : C.texto }}>{t}</button>)}
          </div>
          <select value={sede} onChange={e => setSede(e.target.value)} aria-label="Sede" style={{ border: `1px solid ${C.borde}`, borderRadius: 8, padding: "6px 10px", minHeight: 40, fontSize: 13, fontWeight: 700, background: C.fondo }}>
            <option value="">Todas las sedes</option>{SEDES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* ── Ventas ── */}
      <div style={h2}>Ventas · {nombrePeriodo}</div>
      {verDinero ? <>
        {r.ventas.length === 0 && r.nRemTotal > 0 && (
          <div role="status" style={{ background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", borderRadius: 8, padding: "10px 14px", fontSize: 13.5, marginBottom: 10 }}>
            Hay <b>{r.nRemTotal}</b> remisión{r.nRemTotal === 1 ? "" : "es"} registrada{r.nRemTotal === 1 ? "" : "s"}, pero ninguna cae en este período{sede ? ` y sede (${sede})` : ""}.
            {r.ultimaRem ? <> La más reciente es del <b>{new Date(r.ultimaRem).toLocaleDateString("es-CO")}</b>.</> : null}
            {r.sinFecha > 0 && <> {r.sinFecha} no tiene fecha legible.</>}
            {dias !== 0 && <> <button onClick={() => setDias(0)} style={{ ...btnChico, marginLeft: 6 }}>Ver todo el período</button></>}
          </div>
        )}
        <div style={grid}>
          <Tile t="Ventas" v={cop(r.total)} nota={`${num(r.ventas.length)} venta${r.ventas.length === 1 ? "" : "s"} (remisiones y órdenes)${r.sinPrecio ? `, ${num(r.sinPrecio)} sin precio completo` : ""}`} alerta={r.sinPrecio > 0} />
          <Tile t="Ticket promedio" v={cop(r.conValor ? r.total / r.conValor : 0)} nota="Sobre las ventas con precio" />
          <Tile t="Por cobrar (cartera)" v={cop(r.cartera)} nota={`${r.nCartera} ${r.nCartera === 1 ? "remisión" : "remisiones"} con saldo`} alerta={r.cartera > 0} />
          <Tile t="Cotizaciones" v={num(r.cots.length)} nota={`${r.cotConvertidas} convertida${r.cotConvertidas === 1 ? "" : "s"} en remisión (${pct(r.cotConvertidas, r.cots.length)})`} />
        </div>
        <div style={{ marginBottom: 12 }}>
          <Panel t="Ventas por mes" sub={isG ? "Todo el historial: remisiones y órdenes de producción" : "Todo el historial de tus ventas"} archivo="ventas-por-mes">
            <Tabla cols={["Mes", "Ventas", "Vendido", "Sin precio", "Por cobrar"]} filas={r.meses.map(m => [m.et, m.n, cop(m.v), m.x || 0, cop(m.s)])} />
          </Panel>
        </div>
        <div style={grid2}>
          <Panel t="Ventas en el tiempo" sub="Remisiones y órdenes de producción" ancho={2} archivo="ventas-en-el-tiempo"
            tabla={{ cols: ["Período", "Ventas", "Valor"], filas: r.serie.map(s => [s.largo, s.n, s.v]) }}>
            <Columnas serie={r.serie} fmt={cop} fmtEje={pesosCorto} />
          </Panel>
          <Panel t="Ventas por quien atendió" archivo="ventas-por-vendedor" tabla={{ cols: ["Atendió", "Valor"], filas: r.vend.map(x => [x.k, x.v]) }}>
            <Barras filas={r.vend} fmt={pesosCorto} />
          </Panel>
          <Panel t="Ventas por categoría" archivo="ventas-por-categoria" tabla={{ cols: ["Categoría", "Valor"], filas: r.cat.map(x => [x.k, x.v]) }}>
            <Barras filas={r.cat} fmt={pesosCorto} />
          </Panel>
          <Panel t="Productos que más facturaron" sub="Por valor vendido" archivo="productos-mas-vendidos" tabla={{ cols: ["Producto", "Valor"], filas: r.prod.map(x => [x.k, x.v]) }}>
            <Barras filas={r.prod} fmt={pesosCorto} />
          </Panel>
          <Panel t="Clientes con saldo pendiente" archivo="cartera" tabla={{ cols: ["Cliente", "Saldo"], filas: r.carteraCli.map(x => [x.k, x.v]) }}>
            {r.carteraCli.length ? <Barras filas={r.carteraCli} fmt={pesosCorto} max={8} /> : <Vacio t="Ningún cliente tiene saldo pendiente." />}
          </Panel>
        </div>
      </> : <div style={grid}><Tile t="Ventas registradas" v={num(r.ventas.length)} /></div>}

      {/* ── Producción ── */}
      <div style={h2}>Producción · {nombrePeriodo}</div>
      <div style={grid}>
        <Tile t="Órdenes abiertas" v={num(pr.abiertas)} nota={pr.atrasadas ? `${pr.atrasadas} con más de 3 días` : "Ninguna atrasada"} alerta={pr.atrasadas > 0} />
        <Tile t="Órdenes terminadas" v={num(pr.terminadas)} nota={pr.promedio != null ? `Tardan ${dec(pr.promedio)} días en promedio` : null} />
        <Tile t="Terminadas sin entregar" v={num(pr.sinEntregar)} nota={pr.sinEntregar ? "Esperan despacho" : "Todo entregado"} alerta={pr.sinEntregar > 0} />
        <Tile t="Órdenes entregadas" v={num(pr.entregadas)} />
        <Tile t="Movimientos en camino" v={num(mv.enCamino)} nota={mv.discrepancias ? `${mv.discrepancias} con discrepancia` : `${mv.periodo} en el período`} alerta={mv.discrepancias > 0} />
      </div>
      <div style={grid2}>
        <Panel t="Órdenes terminadas en el tiempo" ancho={2} archivo="ordenes-terminadas" tabla={{ cols: ["Período", "Órdenes"], filas: pr.serie.map(s => [s.largo, s.v]) }}>
          <Columnas serie={pr.serie} color={C.texto} />
        </Panel>
        <Panel t="Órdenes por estado" archivo="ordenes-por-estado" tabla={{ cols: ["Estado", "Órdenes"], filas: pr.estados.map(x => [x.k, x.v]) }}>
          {pr.estados.some(x => x.v) ? <Barras filas={pr.estados} /> : <Vacio t="No hay órdenes abiertas." />}
        </Panel>
        <Panel t="Productos terminados por máquina" sub="Cantidad de productos de cada orden" archivo="produccion-por-maquina" tabla={{ cols: ["Máquina", "Productos"], filas: pr.maquinas.map(x => [x.k, x.v]) }}>
          <Barras filas={pr.maquinas} color={C.texto} />
        </Panel>
        <Panel t="Producido por tipo de producto" sub="Productos terminados y cantidad" archivo="producido-por-tipo" tabla={{ cols: ["Producto", "Terminados"], filas: pr.tipos.map(x => [x.k, x.v]) }}>
          <Barras filas={pr.tipos} />
        </Panel>
      </div>

      {/* ── Inventario ── */}
      <div style={h2}>Inventario{sede ? ` · ${sede}` : ""}</div>
      <div style={grid}>
        <Tile t="Referencias con existencias" v={num(inv.conStock)} />
        <Tile t="Bajo el mínimo" v={num(inv.bajos.length)} alerta={inv.bajos.length > 0} nota={inv.bajos.length ? "Revisar para producir o pedir" : "Todo en orden"} />
        <Tile t="Sin existencias" v={num(inv.agotados)} alerta={inv.agotados > 0} nota="Referencias del inventario manual" />
      </div>
      <div style={grid2}>
        <Panel t="Existencias por categoría" sub="Cada categoría en su unidad" archivo="stock-por-categoria" tabla={{ cols: ["Categoría", "Existencias"], filas: inv.cat.map(x => [x.k, x.v]) }}>
          <Barras filas={inv.cat} />
        </Panel>
        <Panel t="Productos bajo el mínimo" sub="Los más urgentes primero" archivo="bajo-minimo" tabla={{ cols: ["Producto", "Hay", "Mínimo"], filas: inv.bajos.map(b => [b.p.nombre, b.s, b.min]) }}>
          {inv.bajos.length ? <Tabla cols={["Producto", "Hay", "Mínimo"]} filas={inv.bajos.slice(0, 12).map(b => [b.p.nombre, b.s, b.min])} /> : <Vacio t="Ningún producto bajo el mínimo." />}
        </Panel>
      </div>

      {/* ── Chat web ── */}
      {verWeb && <>
        <div style={h2}>Chat web · {nombrePeriodo}</div>
        <div style={grid}>
          <Tile t="Conversaciones" v={num(web.conv)} nota={web.sinLeer ? `${web.sinLeer} sin leer ahora` : "Todo respondido"} alerta={web.sinLeer > 0} />
          <Tile t="Clientes en el sistema" v={num(clientes.length)} />
        </div>
      </>}

      <div style={{ fontSize: 12, color: C.sec, margin: "8px 2px 0" }}>
        Pasa el mouse sobre una barra para ver el detalle. «Ver tabla» muestra los números y «CSV» los descarga para abrirlos en Excel o Power BI.
        Las ventas suman las remisiones (ya con retenciones) y las órdenes de producción de clientes; las cotizaciones no cuentan como venta. En una orden, un precio de ítem de $60.000 o más por m² (o $100.000 por unidad) se toma como total del ítem.
      </div>
    </div>
  );
}
