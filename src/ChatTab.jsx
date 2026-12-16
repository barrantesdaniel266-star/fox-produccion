import React, { useState, useEffect, useRef, useMemo } from "react";
import { collection, doc, setDoc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "./firebase.js";
import { buscarEn, filtrarPorTexto, trozos, CAMPOS_DOC } from "./buscador.js";
import { snapshotDoc, textoDoc, tipoDoc, mismoCliente, TarjetaDoc } from "./chatDoc.jsx";
import { NotaInterna, PanelCliente, MetricasChat, calcMetricas, docsDe, fichaDe } from "./chatCrm.jsx";
import { soloHora, horaLarga, conDias, sonar, durMin, cop, TextoEnlaces, TarjetaProducto, ESTILOS_CHAT } from "./chatComun.jsx";

// Bandeja de chat con clientes de la web. `conversaciones` llega ya en tiempo real desde App.
// Campos nuevos y opcionales en `conversaciones`: ultimoDe ("cliente" | "staff") y esperandoDesde (ms desde que el cliente espera respuesta).
// Campos nuevos y opcionales en `mensajes` (solo del equipo): tipo "producto" y prod {id,nombre,detalle,precio,imagen}.
const ROJO = "#E13E30", NEGRO = "#231f20";
const ESTADO = { abierta: { t: "Abierta", c: "#16a34a" }, en_espera: { t: "En espera", c: "#b45309" }, cerrada: { t: "Cerrada", c: "#64748b" } };
const CAMPOS_CHAT = [
  { id: "cli", peso: 3, get: c => [c.clienteNombre, c.clienteContacto] },
  { id: "msg", peso: 1.5, get: c => [c.ultimoMensaje, c.vendedoraNombre] },
];
const CAMPOS_PROD = [
  { id: "nombre", peso: 3, get: p => [p.nombre, p.calibre, p.medida, p.color] },
  { id: "cat", peso: 1.6, get: p => [p.categoria] },
];
const RESPUESTAS = [
  ["Disponibilidad", "Déjame revisar la disponibilidad en inventario y te confirmo en un momento."],
  ["Medidas", "¿Qué medidas necesitas (largo y alto del cerramiento)? Con eso te calculo la cantidad de malla y postes."],
  ["Entrega", "Hacemos entregas en Bogotá y despachos a todo el país. También puedes recoger en cualquiera de nuestras sedes."],
  ["Medios de pago", "Aceptamos efectivo, transferencia y tarjeta. Los precios ya incluyen IVA."],
  ["Cotización", "Con gusto te preparo la cotización. ¿A qué nombre y a qué número de celular te la envío?"],
  ["Despedida", "¡Gracias por escribirnos! Cualquier cosa, aquí estamos."],
];
const ATIENDE_MS = 120000;   // pasado este tiempo sin latido, la conversación se considera libre
const LATIDO_MS = 30000;
const limpiaTel = v => String(v || "").replace(/\D/g, "").replace(/^57/, "");

// Urgencia según lo que lleva esperando el cliente (conversaciones antiguas sin esperandoDesde usan `ts`)
const espera = c => c.estado === "cerrada" || !(c.sinLeerStaff || c.ultimoDe === "cliente") ? 0 : (c.esperandoDesde || c.ts || 0);
const urgenciaChat = c => {
  const d = espera(c); if (!d) return null;
  const ms = Date.now() - d, m = ms / 60000;
  return m >= 15 ? { n: "crítico", fg: "#fff", bg: "#dc2626", ms } : m >= 5 ? { n: "urgente", fg: "#b91c1c", bg: "#fee2e2", ms } : m >= 2 ? { n: "atender ya", fg: "#b45309", bg: "#fffbeb", ms } : { n: "nuevo", fg: "#15803d", bg: "#f0fdf4", ms };
};

function Resaltado({ texto, q }) {
  return <>{trozos(texto, q).map((s, i) => s.hit ? <mark key={i} style={{ background: "#fde68a", color: "inherit", borderRadius: 3 }}>{s.t}</mark> : <React.Fragment key={i}>{s.t}</React.Fragment>)}</>;
}

const ESTILOS_TAB = `
.fxct{display:grid;grid-template-columns:minmax(260px,340px) 1fr;gap:14px;height:calc(100vh - 230px);min-height:520px}
.fxct-volver{display:none}
.fxct[data-panel="si"]{grid-template-columns:minmax(240px,300px) 1fr 310px}
.fxct-crm{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px;overflow-y:auto;display:flex;flex-direction:column;gap:14px}
.fxct-nopanel{display:none}
@media(max-width:1200px){
 .fxct[data-panel="si"]{grid-template-columns:minmax(260px,340px) 1fr}
 .fxct-crm{position:fixed;top:0;right:0;bottom:0;width:min(360px,100%);z-index:70;border-radius:0;box-shadow:-8px 0 32px rgba(0,0,0,.3)}
}
@media(max-width:800px){
 .fxct[data-panel="si"]{grid-template-columns:1fr}
 .fxct{grid-template-columns:1fr;height:calc(100vh - 190px);min-height:480px}
 .fxct[data-vista="lista"] .fxct-conv{display:none}
 .fxct[data-vista="chat"] .fxct-lista{display:none}
 .fxct-volver{display:inline-block}
}
`;

export default function ChatTab({ conversaciones, user }) {
  const [selId, setSelId] = useState(null);
  const [filtro, setFiltro] = useState("porResponder");
  const [q, setQ] = useState("");
  const [msgs, setMsgs] = useState([]);
  const [borradores, setBorradores] = useState({});   // un borrador por conversación
  const [pend, setPend] = useState([]);               // mensajes en proceso o fallidos: {id, convId, texto, extra, estado}
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0);
  const [vista, setVista] = useState("lista");        // en pantallas angostas: lista | chat
  const [popover, setPopover] = useState("");         // "" | "producto" | "respuestas"
  const [prod, setProd] = useState("");
  const [inventario, setInventario] = useState([]);
  const [panel, setPanel] = useState(false);         // panel lateral: nota interna + cliente
  const [clientes, setClientes] = useState([]);
  const [remisiones, setRemisiones] = useState([]);
  const [cargaDatos, setCargaDatos] = useState(false);
  const [datosOk, setDatosOk] = useState(false);
  const [metas, setMetas] = useState({});               // chatMeta/{convId}: nota interna y latido (solo equipo)
  const [docQ, setDocQ] = useState("");
  const [visible, setVisible] = useState(() => document.visibilityState === "visible");
  const fin = useRef(null);
  const campo = useRef(null);
  const email = String(user.email || user.username || "").toLowerCase();

  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 15000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const f = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);
  // Inventario para sugerir productos (solo se lee mientras la bandeja está abierta)
  useEffect(() => onSnapshot(collection(db, "inventario"), s => setInventario(s.docs.map(d => ({ id: d.id, ...d.data() }))), () => {}), []);

  // Notas internas y quién atiende (colección solo del equipo)
  useEffect(() => onSnapshot(collection(db, "chatMeta"), s => { const m = {}; s.docs.forEach(d => { m[d.id] = d.data(); }); setMetas(m); }, () => {}), []);
  // Clientes y ventas (solo lectura, solo staff): se cargan al abrir la primera conversación
  useEffect(() => {
    if (!cargaDatos) return;
    let n = 0; const ok = () => { if (++n >= 2) setDatosOk(true); };
    const a = onSnapshot(collection(db, "clientes"), s => { setClientes(s.docs.map(d => ({ id: d.id, ...d.data() }))); ok(); }, () => ok());
    const b = onSnapshot(collection(db, "remisiones"), s => { setRemisiones(s.docs.map(d => ({ id: d.id, ...d.data() }))); ok(); }, () => ok());
    return () => { a(); b(); };
  }, [cargaDatos]);
  const metasRef = useRef(metas); metasRef.current = metas;
  // Latido: mientras la conversación está abierta y a la vista, se refresca cada ~30 s quién la atiende
  useEffect(() => {
    if (!selId || vista === "lista" || !visible) return;
    const id = selId;
    const otro = () => { const m = metasRef.current[id]; return m && m.atiende && m.atiende !== email && Date.now() - (m.atiendeTs || 0) < ATIENDE_MS; };
    const latir = () => { if (!otro()) setDoc(doc(db, "chatMeta", id), { atiende: email, atiendeNombre: String(user.name || email).slice(0, 80), atiendeTs: Date.now() }, { merge: true }).catch(() => {}); };
    latir(); const t = setInterval(latir, LATIDO_MS);
    return () => { clearInterval(t); if (metasRef.current[id]?.atiende === email) setDoc(doc(db, "chatMeta", id), { atiendeTs: 0 }, { merge: true }).catch(() => {}); };
  }, [selId, vista, visible, email, user.name]);

  // Aviso sonoro cuando entra un mensaje nuevo de un cliente (sube la cuenta de chats por responder)
  const porResponder = conversaciones.filter(c => espera(c)).length;
  const stamps = conversaciones.map(c => c.sinLeerStaff ? c.ts : 0).reduce((a, b) => Math.max(a, b), 0);
  const prevStamp = useRef(null);
  useEffect(() => {
    if (prevStamp.current !== null && stamps > prevStamp.current) sonar();
    prevStamp.current = stamps;
  }, [stamps]);

  const activas = conversaciones.filter(c => c.estado !== "cerrada").length;
  const lista = useMemo(() => {
    const base = conversaciones.filter(c => filtro === "todas" ? true : filtro === "cerrada" ? c.estado === "cerrada" : filtro === "activas" ? c.estado !== "cerrada" : !!espera(c));
    return filtrarPorTexto(base, CAMPOS_CHAT, q).slice().sort((a, b) => {
      const ua = espera(a), ub = espera(b);
      if (!!ua !== !!ub) return ua ? -1 : 1;
      if (ua && ub) return ua - ub;           // el que lleva más esperando, arriba
      return (b.ts || 0) - (a.ts || 0);
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversaciones, filtro, q, tick]);
  const sel = conversaciones.find(c => c.id === selId);
  const texto = borradores[selId] || "";
  const setTexto = v => setBorradores(b => ({ ...b, [selId]: typeof v === "function" ? v(b[selId] || "") : v }));

  const abrir = id => { setSelId(id); setVista("chat"); setPopover(""); setErr(""); setProd(""); setDocQ(""); setCargaDatos(true); };

  useEffect(() => {
    setMsgs([]);
    if (!selId) return;
    return onSnapshot(query(collection(db, "mensajes"), where("convId", "==", selId)),
      s => { setMsgs(s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.ts - b.ts)); setErr(e => e === "No se pudieron cargar los mensajes." ? "" : e); },
      () => setErr("No se pudieron cargar los mensajes."));
  }, [selId]);

  const todos = useMemo(() => {
    const ids = new Set(msgs.map(m => m.id));
    return [...msgs, ...pend.filter(p => p.convId === selId && !ids.has(p.id)).map(p => ({ id: p.id, de: "vendedora", vendedoraName: user.name, texto: p.texto, ts: p.ts, tipo: p.msgExtra?.tipo, prod: p.msgExtra?.prod, doc: p.msgExtra?.doc, _estado: p.estado }))].sort((a, b) => a.ts - b.ts);
  }, [msgs, pend, selId, user.name]);
  useEffect(() => { fin.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [todos.length, selId]);

  // Marcar como leída solo con la pestaña a la vista y la conversación abierta
  useEffect(() => {
    if (sel?.sinLeerStaff && visible && vista !== "lista") setDoc(doc(db, "conversaciones", sel.id), { sinLeerStaff: false }, { merge: true }).catch(() => {});
  }, [sel?.id, sel?.sinLeerStaff, visible, vista]);

  const patch = d => setDoc(doc(db, "conversaciones", sel.id), d, { merge: true }).catch(() => setErr("No se pudo actualizar. Revisa tu conexión."));

  // Un mensaje del equipo. Se puede reintentar sin duplicar (el id del mensaje es fijo).
  const despachar = async p => {
    const conv = conversaciones.find(c => c.id === p.convId) || {};
    if (!p.msgOk) {
      await setDoc(doc(db, "mensajes", p.id), { convId: p.convId, de: "vendedora", vendedoraName: user.name, texto: p.texto, ts: p.ts, ...(p.msgExtra || {}) });
      setPend(l => l.map(x => x.id === p.id ? { ...x, msgOk: true } : x));
    }
    const esperaMs = espera(conv) ? p.ts - espera(conv) : null;
    await setDoc(doc(db, "conversaciones", p.convId), {
      ultimoMensaje: p.texto.slice(0, 120), ts: p.ts, estado: "abierta", ultimoDe: "staff", esperandoDesde: 0, sinLeerStaff: false,
      ...(conv.vendedoraAsignada ? {} : { vendedoraAsignada: email, vendedoraNombre: user.name }),
      ...(esperaMs != null && conv.primeraRespuestaMs == null ? { primeraRespuestaMs: esperaMs, primeraRespuestaTs: p.ts } : {}),
    }, { merge: true });
    setDoc(doc(db, "chatMeta", p.convId), { atiende: email, atiendeNombre: String(user.name || email).slice(0, 80), atiendeTs: Date.now() }, { merge: true }).catch(() => {});
  };
  const intentar = p => {
    setPend(l => l.map(x => x.id === p.id ? { ...x, estado: "enviando" } : x));
    let listo = false;
    const t = setTimeout(() => { if (!listo) setPend(l => l.map(x => x.id === p.id && x.estado === "enviando" ? { ...x, estado: "error" } : x)); }, 12000);
    despachar(p).then(() => { listo = true; clearTimeout(t); setPend(l => l.filter(x => x.id !== p.id)); })
      .catch(() => { listo = true; clearTimeout(t); setPend(l => l.map(x => x.id === p.id ? { ...x, estado: "error" } : x)); setErr("No se pudo enviar. Toca «Reintentar» en el mensaje."); });
  };
  const mandar = (conv, t, msgExtra) => {
    const p = { id: "m_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), convId: conv.id, texto: t, ts: Date.now(), msgExtra, estado: "enviando", msgOk: false };
    setPend(l => [...l, p]); intentar(p);
  };

  const enviar = e => {
    e?.preventDefault?.();
    const t = texto.trim().slice(0, 1500);
    if (!t || !sel) return;
    setTexto(""); setErr(""); setPopover("");
    mandar(sel, t);
  };
  const teclas = e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); enviar(); } };

  // Sugerir producto: se envía como tarjeta (solo datos públicos; nunca costo ni precio mínimo)
  const enviarProducto = p => {
    if (!sel) return;
    const precio = Number(p.precioWeb) > 0 ? Number(p.precioWeb) : 0;
    const detalle = [p.categoria, p.calibre && "Cal. " + p.calibre, p.medida, p.color].filter(Boolean).join(" · ").slice(0, 160);
    const imagen = /^https?:\/\//.test(p.imagenWeb || "") && String(p.imagenWeb).length < 500 ? p.imagenWeb : "";
    mandar(sel, `📦 ${p.nombre}${precio ? " · " + cop(precio) : ""}`.slice(0, 300), { tipo: "producto", prod: { id: p.id, nombre: String(p.nombre || "").slice(0, 160), detalle, precio, ...(imagen ? { imagen } : {}) } });
    setProd(""); setPopover(""); setErr("");
  };
  // Documento: viaja una copia mínima (sin costos, abonos ni saldos); el cliente no lee `remisiones`
  const enviarDocumento = d => {
    if (!sel) return;
    if (!mismoCliente(d, sel.clienteNombre, sel.clienteContacto) && !window.confirm(`El documento ${tipoDoc(d)} ${d.numero} está a nombre de «${d.cliente?.nombre || "otro cliente"}», no del cliente de este chat. ¿Enviarlo de todos modos?`)) return;
    const s = snapshotDoc(d);
    mandar(sel, textoDoc(s), { tipo: "documento", doc: s });
    setDocQ(""); setPopover(""); setErr("");
  };
  const fichaSel = useMemo(() => sel ? fichaDe(sel, clientes).c : null, [sel?.id, clientes]);
  const docsSel = useMemo(() => sel ? docsDe(sel, fichaSel, remisiones) : [], [sel?.id, fichaSel, remisiones]);
  const resDoc = useMemo(() => docQ.trim() ? buscarEn(remisiones, CAMPOS_DOC, docQ, { limite: 8 }).map(r => r.item) : docsSel.slice(0, 8), [docQ, remisiones, docsSel]);
  const resProd = useMemo(() => prod.trim() ? buscarEn(inventario, CAMPOS_PROD, prod, { limite: 8 }).map(r => r.item) : [], [prod, inventario]);

  const metricas = useMemo(() => calcMetricas(conversaciones, espera), [conversaciones, tick]);   // eslint-disable-line react-hooks/exhaustive-deps
  const metaSel = sel ? metas[sel.id] : null;
  const atiendeOtro = metaSel && metaSel.atiende && metaSel.atiende !== email && Date.now() - (metaSel.atiendeTs || 0) < ATIENDE_MS ? (metaSel.atiendeNombre || metaSel.atiende) : "";
  const criticos = conversaciones.filter(c => (urgenciaChat(c)?.ms || 0) >= 5 * 60000).length;
  const miChat = !!sel && sel.vendedoraAsignada === email;
  const filas = conDias(todos);
  const caja = { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12 };

  return (
    <div>
      <style>{ESTILOS_CHAT + ESTILOS_TAB}</style>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        {[["Esperando respuesta", porResponder, porResponder ? "#b45309" : "#15803d", "#fff"], ["Esperan +5 min", criticos, criticos ? "#fff" : "#15803d", criticos ? "#dc2626" : "#fff"], ["Activas", activas, NEGRO, "#fff"]].map(([t, n, c, bg]) => (
          <div key={t} style={{ background: bg, border: "1px solid #e2e8f0", borderRadius: 12, padding: "8px 16px", minWidth: 120 }}>
            <div style={{ fontSize: 21, fontWeight: 800, color: c }}>{n}</div><div style={{ fontSize: 12, color: bg === "#dc2626" ? "#fee2e2" : "#64748b" }}>{t}</div>
          </div>
        ))}
      </div>

      <MetricasChat m={metricas} />
      <div className="fxct" data-vista={vista} data-panel={panel && sel ? "si" : "no"}>
        <div className="fxct-lista" style={{ ...caja, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ display: "flex", gap: 4, padding: 8, borderBottom: "1px solid #e2e8f0" }}>
            {[["porResponder", "Por responder", porResponder], ["activas", "Activas", activas], ["cerrada", "Cerradas", 0], ["todas", "Todas", 0]].map(([k, l, n]) => (
              <button key={k} onClick={() => setFiltro(k)} style={{ flex: k === "porResponder" || k === "activas" ? 1 : "0 0 auto", minHeight: 44, padding: "0 8px", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12.5, background: filtro === k ? ROJO : "#f1f5f9", color: filtro === k ? "#fff" : "#475569" }}>
                {l}{n > 0 && <span style={{ marginLeft: 4, background: filtro === k ? "#fff" : "#e2e8f0", color: "#231f20", borderRadius: 999, padding: "0 6px", fontSize: 11.5 }}>{n}</span>}
              </button>
            ))}
          </div>
          <input className="fxc-in" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar cliente o mensaje…" aria-label="Buscar conversación" style={{ margin: 8 }} />
          <div style={{ overflowY: "auto", flex: 1 }}>
            {lista.length === 0 && <div style={{ padding: 24, color: "#94a3b8", fontSize: 14, textAlign: "center" }}>{filtro === "porResponder" && !q ? "Nadie está esperando respuesta." : "Sin conversaciones."}</div>}
            {lista.map(c => {
              const u = urgenciaChat(c);
              return (
                <div key={c.id} onClick={() => abrir(c.id)} className={u && u.ms >= 2 * 60000 && selId !== c.id ? "fxc-flash" : ""} style={{ padding: "10px 12px", minHeight: 44, borderBottom: "1px solid #f1f5f9", cursor: "pointer", background: selId === c.id ? "#fef2f2" : "#fff" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <b style={{ fontSize: 14 }}>{c.sinLeerStaff && <span style={{ color: ROJO }}>● </span>}<Resaltado texto={c.clienteNombre} q={q} /></b>
                    <span style={{ fontSize: 11, color: "#94a3b8", whiteSpace: "nowrap" }}>{c.ts ? horaLarga(c.ts) : ""}</span>
                  </div>
                  <div style={{ fontSize: 13, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.ultimoDe === "staff" ? "Tú: " : ""}{c.ultimoMensaje || "—"}</div>
                  <div style={{ fontSize: 11, marginTop: 3, display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                    {u && <span style={{ background: u.bg, color: u.fg, borderRadius: 999, padding: "1px 8px", fontWeight: 800 }}>{durMin(u.ms)} · {u.n}</span>}
                    {metas[c.id]?.nota && <span title="Tiene nota interna">📝</span>}
                    {metas[c.id]?.atiende && metas[c.id].atiende !== email && Date.now() - (metas[c.id].atiendeTs || 0) < ATIENDE_MS && <span style={{ color: "#1d4ed8", fontWeight: 700 }}>👁 {metas[c.id].atiendeNombre || "Alguien"}</span>}
                    <span style={{ color: ESTADO[c.estado]?.c }}>{ESTADO[c.estado]?.t || c.estado}{c.vendedoraNombre ? ` · ${c.vendedoraNombre}` : " · Sin asignar"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="fxct-conv" style={{ ...caja, display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 0 }}>
          {!sel ? <div style={{ margin: "auto", color: "#94a3b8", textAlign: "center", padding: 20 }}><div style={{ fontSize: 38 }}>💬</div>Elige una conversación para responder</div> : (
            <>
              <div style={{ padding: "10px 14px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <button className="fxc-btn fxct-volver" onClick={() => setVista("lista")} style={{ background: "#f1f5f9", color: NEGRO }} aria-label="Volver a la lista">←</button>
                  <div style={{ minWidth: 0 }}>
                    <b>{sel.clienteNombre}</b>
                    <div style={{ fontSize: 13, color: "#64748b" }}>
                      {sel.clienteContacto} · <a href={`https://wa.me/57${limpiaTel(sel.clienteContacto)}`} target="_blank" rel="noreferrer" style={{ color: "#16a34a" }}>WhatsApp</a>
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="fxc-btn" onClick={() => setPanel(p => !p)} aria-pressed={panel} style={{ background: panel ? NEGRO : "#fff", border: "1px solid #cbd5e1", color: panel ? "#fff" : NEGRO, padding: "0 12px", fontSize: 13 }}>{metaSel?.nota ? "📝 " : ""}Cliente</button>
                  {!miChat && <button className="fxc-btn" onClick={() => patch({ vendedoraAsignada: email, vendedoraNombre: user.name })} style={{ background: "#fff", border: "1px solid #cbd5e1", color: NEGRO, padding: "0 12px", fontSize: 13 }}>{sel.vendedoraAsignada ? "Tomar de " + (sel.vendedoraNombre || "otra") : "Atender"}</button>}
                  {sel.estado !== "cerrada"
                    ? <button className="fxc-btn" onClick={() => patch({ estado: "cerrada" })} style={{ background: "#fff", border: "1px solid #cbd5e1", color: NEGRO, padding: "0 12px", fontSize: 13 }}>Cerrar</button>
                    : <button className="fxc-btn" onClick={() => patch({ estado: "abierta" })} style={{ background: "#fff", border: "1px solid #cbd5e1", color: NEGRO, padding: "0 12px", fontSize: 13 }}>Reabrir</button>}
                </div>
              </div>
              {atiendeOtro && <div style={{ background: "#fef3c7", color: "#92400e", padding: "7px 14px", fontSize: 13, fontWeight: 700, borderBottom: "1px solid #fde68a" }}>👁 {atiendeOtro} está atendiendo esta conversación ahora.</div>}
              {sel.vendedoraAsignada && !miChat && <div style={{ background: "#eff6ff", color: "#1d4ed8", padding: "7px 14px", fontSize: 13, fontWeight: 700, borderBottom: "1px solid #bfdbfe" }}>Atendida por {sel.vendedoraNombre || sel.vendedoraAsignada}. Si respondes, también quedas en la conversación.</div>}
              <div style={{ flex: 1, overflowY: "auto", padding: 12, background: "#f1f5f9", display: "flex", flexDirection: "column", gap: 8 }}>
                {filas.map(m => m.sep
                  ? <div key={m.k} className="fxc-dia">{m.sep}</div>
                  : (
                    <div key={m.id} className="fxc-msg" style={{ alignSelf: m.de === "cliente" ? "flex-start" : "flex-end", background: m.de === "cliente" ? "#fff" : m.de === "agente" ? "#ede9fe" : ROJO, color: m.de === "vendedora" ? "#fff" : "#0f172a", opacity: m._estado ? .8 : 1 }}>
                      <small>{m.de === "cliente" ? sel.clienteNombre : m.de === "agente" ? "Agente IA" : (m.vendedoraName || "Vendedora")}</small>
                      {m.tipo === "documento" && m.doc ? <TarjetaDoc d={m.doc} color={ROJO} /> : m.tipo === "producto" && m.prod ? <TarjetaProducto p={m.prod} color={ROJO} /> : <TextoEnlaces texto={m.texto} oscuro={m.de === "vendedora"} />}
                      <time>{m._estado === "enviando" ? "Enviando…" : m._estado === "error" ? <>No enviado <button type="button" className="fxc-reint" onClick={() => intentar(pend.find(p => p.id === m.id))}>Reintentar</button></> : soloHora(m.ts)}</time>
                    </div>
                  ))}
                <div ref={fin} />
              </div>
              {err && <div role="alert" style={{ color: "#dc2626", fontSize: 13, padding: "6px 12px", background: "#fef2f2" }}>{err}</div>}

              <div style={{ display: "flex", gap: 6, padding: "8px 10px 0", flexWrap: "wrap", position: "relative" }}>
                <button className="fxc-chip" onClick={() => setPopover(p => p === "producto" ? "" : "producto")}>📦 Producto</button>
                <button className="fxc-chip" onClick={() => setPopover(p => p === "documento" ? "" : "documento")}>📄 Documento</button>
                <button className="fxc-chip" onClick={() => setPopover(p => p === "respuestas" ? "" : "respuestas")}>⚡ Respuestas rápidas</button>
                {popover && (
                  <div style={{ position: "absolute", bottom: "100%", left: 10, marginBottom: 6, width: 340, maxWidth: "calc(100% - 20px)", maxHeight: 320, overflowY: "auto", background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, boxShadow: "0 8px 24px rgba(0,0,0,.18)", padding: 8, zIndex: 5 }}>
                    {popover === "respuestas" && RESPUESTAS.map(([t, x]) => (
                      <div key={t} onClick={() => { setTexto(x); setPopover(""); campo.current?.focus(); }} style={{ padding: "10px 8px", minHeight: 44, borderRadius: 8, cursor: "pointer", fontSize: 13.5 }}><b>{t}</b><div style={{ color: "#64748b", fontSize: 12.5 }}>{x.slice(0, 70)}…</div></div>
                    ))}
                    {popover === "documento" && <>
                      <input className="fxc-in" autoFocus value={docQ} onChange={e => setDocQ(e.target.value)} placeholder="Buscar por número, cliente o producto…" aria-label="Buscar documento" style={{ width: "100%" }} />
                      {!datosOk && <div style={{ fontSize: 12.5, color: "#94a3b8", padding: 8 }}>Cargando documentos…</div>}
                      {datosOk && !docQ.trim() && <div style={{ fontSize: 12, color: "#64748b", padding: "6px 8px" }}>{docsSel.length ? "Documentos de este cliente" : "No hay documentos de este cliente. Busca por número o nombre."}</div>}
                      {resDoc.map(d => (
                        <div key={d.id} onClick={() => enviarDocumento(d)} style={{ padding: "8px", minHeight: 44, borderRadius: 8, cursor: "pointer", fontSize: 13.5, display: "flex", justifyContent: "space-between", gap: 8 }}>
                          <span><b>{tipoDoc(d)} {d.numero}</b><div style={{ color: "#64748b", fontSize: 12 }}>{d.cliente?.nombre || "Sin nombre"}{d.timestamp ? " · " + horaLarga(d.timestamp) : ""}</div></span>
                          <b style={{ color: ROJO, whiteSpace: "nowrap" }}>{cop(d.total)}</b>
                        </div>
                      ))}
                      {datosOk && docQ.trim() && resDoc.length === 0 && <div style={{ fontSize: 12.5, color: "#94a3b8", padding: 8 }}>Sin coincidencias.</div>}
                      <div style={{ fontSize: 11.5, color: "#94a3b8", padding: 8 }}>Al cliente le llega una tarjeta con número, total y líneas (sin saldos ni costos). El PDF se comparte aparte desde Ventas → Compartir.</div>
                    </>}
                    {popover === "producto" && <>
                      <input className="fxc-in" autoFocus value={prod} onChange={e => setProd(e.target.value)} placeholder="Buscar producto (ej. malla cal 12)…" aria-label="Buscar producto" style={{ width: "100%" }} />
                      {resProd.map(p => (
                        <div key={p.id} onClick={() => enviarProducto(p)} style={{ padding: "8px", minHeight: 44, borderRadius: 8, cursor: "pointer", fontSize: 13.5, display: "flex", justifyContent: "space-between", gap: 8 }}>
                          <span><b><Resaltado texto={p.nombre || ""} q={prod} /></b><div style={{ color: "#64748b", fontSize: 12 }}>{[p.categoria, p.calibre && "Cal. " + p.calibre, p.medida, p.color].filter(Boolean).join(" · ")}</div></span>
                          <b style={{ color: ROJO, whiteSpace: "nowrap" }}>{Number(p.precioWeb) > 0 ? cop(p.precioWeb) : "Sin precio"}</b>
                        </div>
                      ))}
                      {prod.trim() && resProd.length === 0 && <div style={{ fontSize: 12.5, color: "#94a3b8", padding: 8 }}>Sin coincidencias.</div>}
                      {!prod.trim() && <div style={{ fontSize: 12.5, color: "#94a3b8", padding: 8 }}>Escribe para buscar; al tocar un producto se envía como tarjeta al cliente.</div>}
                    </>}
                  </div>
                )}
              </div>
              <form onSubmit={enviar} style={{ display: "flex", gap: 8, padding: 10, alignItems: "flex-end" }}>
                <textarea ref={campo} className="fxc-in" value={texto} onChange={e => setTexto(e.target.value)} onKeyDown={teclas} rows={Math.min(5, Math.max(1, texto.split("\n").length))} maxLength={1500}
                  placeholder={sel.estado === "cerrada" ? "Chat cerrado: al responder se reabre" : "Escribe una respuesta… (Enter envía, Shift+Enter nueva línea)"} aria-label="Respuesta" style={{ flex: 1, resize: "none" }} />
                <button className="fxc-btn" disabled={!texto.trim()} style={{ background: ROJO, color: "#fff", padding: "0 18px" }}>Enviar</button>
              </form>
            </>
          )}
        </div>
        {panel && sel && (
          <aside className="fxct-crm" aria-label="Nota interna y cliente">
            <div><PanelCliente conv={sel} clientes={clientes} remisiones={remisiones} cargando={!datosOk} onEnviarDoc={enviarDocumento} onClose={() => setPanel(false)} /></div>
            <NotaInterna key={sel.id} convId={sel.id} meta={metaSel} user={user} />
          </aside>
        )}
      </div>
    </div>
  );
}
