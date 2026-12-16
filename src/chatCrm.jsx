import React, { useState, useMemo } from "react";
import { setDoc, doc } from "firebase/firestore";
import { db } from "./firebase.js";
import { buscarEn, CAMPOS_CLIENTE, norm } from "./buscador.js";
import { cop, durMin, horaLarga } from "./chatComun.jsx";
import { ultimos10, mismoCliente, tipoDoc } from "./chatDoc.jsx";

// Panel lateral del chat: nota interna (solo equipo) y ficha/ventas del cliente (solo lectura).
// Todo es de uso interno: la nota vive en `chatMeta/{convId}` (staff), NUNCA en `conversaciones`,
// porque el visitante puede leer su propio documento de conversación.
const ROJO = "#E13E30", NEGRO = "#231f20";

// Ficha de `clientes` que corresponde al chat: teléfono, correo o nombre exacto; si no, la más parecida (aproximada)
export function fichaDe(conv, clientes) {
  const t = ultimos10(conv.clienteContacto), n = norm(conv.clienteNombre).trim();
  const mail = String(conv.clienteContacto || "").includes("@") ? String(conv.clienteContacto).trim().toLowerCase() : "";
  const por = f => clientes.find(f);
  const c = (t.length >= 7 && por(x => [x.telefono, x.celular].some(v => ultimos10(v) === t)))
    || (mail && por(x => String(x.email || "").trim().toLowerCase() === mail))
    || (n.length >= 3 && por(x => [x.nombre, ...(x.aliases || [])].some(v => norm(v).trim() === n)));
  if (c) return { c, exacto: true };
  const r = n.length >= 3 ? buscarEn(clientes, CAMPOS_CLIENTE, conv.clienteNombre, { limite: 1 })[0] : null;
  return r ? { c: r.item, exacto: false } : { c: null, exacto: false };
}

// Documentos (remisiones y cotizaciones) del cliente del chat
export function docsDe(conv, ficha, remisiones) {
  const nombre = ficha?.nombre || conv.clienteNombre, tel = ficha?.telefono || ficha?.celular || conv.clienteContacto;
  const dn = String(ficha?.docNumero || "").replace(/\D/g, "");
  return remisiones.filter(d => mismoCliente(d, nombre, tel) || (dn.length >= 5 && String(d.cliente?.docNumero || "").replace(/\D/g, "") === dn))
    .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
}

export function NotaInterna({ convId, meta, user }) {
  const [txt, setTxt] = useState(meta?.nota || "");
  const [estado, setEstado] = useState("");
  const sucio = txt !== (meta?.nota || "");
  const guardar = async () => {
    setEstado("Guardando…");
    try {
      await setDoc(doc(db, "chatMeta", convId), { nota: txt.trim().slice(0, 2000), notaPor: user.name || "", notaTs: Date.now() }, { merge: true });
      setEstado("Guardada");
    } catch { setEstado("No se pudo guardar. Intenta de nuevo."); }
  };
  return (
    <div>
      <b style={{ fontSize: 13 }}>Nota interna <span style={{ fontWeight: 500, color: "#64748b" }}>· solo el equipo la ve</span></b>
      <textarea className="fxc-in" value={txt} onChange={e => { setTxt(e.target.value); setEstado(""); }} rows={4} maxLength={2000} placeholder="Ej.: pidió 30 m de malla, vuelve el viernes…" aria-label="Nota interna" style={{ width: "100%", marginTop: 6, resize: "vertical", background: "#fffbeb" }} />
      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
        <button className="fxc-btn" onClick={guardar} disabled={!sucio} style={{ background: NEGRO, color: "#fff", padding: "0 16px", fontSize: 14 }}>Guardar nota</button>
        <span style={{ fontSize: 12, color: estado.startsWith("No") ? "#dc2626" : "#64748b" }}>{estado || (meta?.notaTs ? `${meta.notaPor || "Equipo"} · ${horaLarga(meta.notaTs)}` : "")}</span>
      </div>
    </div>
  );
}

export function PanelCliente({ conv, clientes, remisiones, cargando, onEnviarDoc, onClose }) {
  const { c, exacto } = useMemo(() => fichaDe(conv, clientes), [conv.id, conv.clienteNombre, conv.clienteContacto, clientes]);
  const docs = useMemo(() => docsDe(conv, c, remisiones), [conv.id, c, remisiones]);
  const rem = docs.filter(d => d.tipo === "remision");
  const total = rem.reduce((a, d) => a + (Number(d.total) || 0), 0);
  const saldo = rem.reduce((a, d) => a + (Number(d.saldo) || 0), 0);
  const fila = (k, v) => v ? <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13 }}><span style={{ color: "#64748b" }}>{k}</span><b style={{ textAlign: "right", wordBreak: "break-word" }}>{v}</b></div> : null;
  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <b style={{ fontSize: 15 }}>Cliente</b>
        <button className="fxc-btn fxct-cerrar" onClick={onClose} aria-label="Cerrar panel" style={{ background: "#f1f5f9", color: NEGRO }}>×</button>
      </div>
      {cargando ? <div style={{ color: "#94a3b8", fontSize: 13 }}>Cargando…</div> : (
        <>
          {c ? (
            <div style={{ display: "grid", gap: 4, background: "#f8fafc", borderRadius: 10, padding: 10 }}>
              {!exacto && <div style={{ fontSize: 12, color: "#b45309", fontWeight: 700 }}>Coincidencia aproximada por nombre. Verifica que sea la misma persona.</div>}
              <b>{c.nombre}</b>
              {fila("Documento", [c.docTipo, c.docNumero].filter(Boolean).join(" "))}
              {fila("Teléfono", c.telefono || c.celular)}
              {fila("Correo", c.email)}
              {fila("Dirección", [c.direccion, c.ciudad].filter(Boolean).join(", "))}
            </div>
          ) : <div style={{ fontSize: 13, color: "#64748b", background: "#f8fafc", borderRadius: 10, padding: 10 }}>No está en la lista de clientes. Aparecerá cuando se le haga una venta.</div>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, margin: "10px 0" }}>
            {[["Compras", rem.length, NEGRO], ["Comprado", cop(total), NEGRO], ["Saldo pendiente", cop(saldo), saldo > 0 ? "#b91c1c" : "#15803d"], ["Cotizaciones", docs.length - rem.length, NEGRO]].map(([t, v, col]) => (
              <div key={t} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "6px 10px" }}><div style={{ fontWeight: 800, color: col }}>{v}</div><div style={{ fontSize: 11.5, color: "#64748b" }}>{t}</div></div>
            ))}
          </div>
          <b style={{ fontSize: 13 }}>Últimos documentos</b>
          {docs.length === 0 && <div style={{ fontSize: 13, color: "#94a3b8", padding: "6px 0" }}>Sin ventas ni cotizaciones registradas.</div>}
          {docs.slice(0, 6).map(d => (
            <div key={d.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, borderBottom: "1px solid #f1f5f9", padding: "6px 0", fontSize: 13 }}>
              <span><b>{tipoDoc(d)} {d.numero}</b><div style={{ color: "#64748b", fontSize: 12 }}>{d.timestamp ? horaLarga(d.timestamp) : ""} · {cop(d.total)}{d.tipo === "remision" && Number(d.saldo) > 0 ? <b style={{ color: "#b91c1c" }}> · debe {cop(d.saldo)}</b> : ""}</div></span>
              <button className="fxc-btn" onClick={() => onEnviarDoc(d)} style={{ background: ROJO, color: "#fff", padding: "0 12px", fontSize: 13 }}>Enviar</button>
            </div>
          ))}
        </>
      )}
    </>
  );
}

// Métricas de atención: tiempo de primera respuesta (hoy / 7 días) y chats sin responder
const horaBogota0 = () => { const d = Date.now() - 5 * 3600e3; return d - (d % 864e5) + 5 * 3600e3; };
export const creadaTs = c => /^c_[0-9a-z]{8}/.test(c.id || "") ? parseInt(c.id.slice(2, 10), 36) : (c.ts || 0);
export function calcMetricas(convs, esperaFn) {
  const hoy = horaBogota0(), sem = hoy - 6 * 864e5;
  const por = desde => {
    const r = convs.filter(c => c.primeraRespuestaMs != null && (c.primeraRespuestaTs || c.ts || 0) >= desde);
    const med = r.length ? r.reduce((a, c) => a + c.primeraRespuestaMs, 0) / r.length : null;
    return { n: r.length, med, nuevos: convs.filter(c => creadaTs(c) >= desde).length };
  };
  const sin = convs.filter(c => esperaFn(c));
  return { hoy: por(hoy), sem: por(sem), sin: sin.length, sinMucho: sin.filter(c => Date.now() - esperaFn(c) >= 15 * 60000).length };
}

export function MetricasChat({ m }) {
  const celda = (t, v, sub, col = NEGRO) => <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "8px 14px", minWidth: 128 }}><div style={{ fontSize: 20, fontWeight: 800, color: col }}>{v}</div><div style={{ fontSize: 12, color: "#64748b" }}>{t}</div>{sub && <div style={{ fontSize: 11, color: "#94a3b8" }}>{sub}</div>}</div>;
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
      {celda("1.ª respuesta hoy", m.hoy.med == null ? "—" : durMin(m.hoy.med), `${m.hoy.n} respondidos · ${m.hoy.nuevos} chats nuevos`)}
      {celda("1.ª respuesta 7 días", m.sem.med == null ? "—" : durMin(m.sem.med), `${m.sem.n} respondidos · ${m.sem.nuevos} chats nuevos`)}
      {celda("Sin responder", m.sin, m.sinMucho ? `${m.sinMucho} con más de 15 min` : "ninguno crítico", m.sin ? "#b45309" : "#15803d")}
    </div>
  );
}
