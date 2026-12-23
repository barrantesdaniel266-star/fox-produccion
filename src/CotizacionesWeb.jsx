// Cotizaciones que envían los clientes con cuenta desde la web (misma idea que en Atlanta).
import React, { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db, mensajeError } from "./firebase.js";

const ESTADOS = { nueva: "Nueva", contactada: "Contactada", convertida: "Convertida", descartada: "Descartada" };
const COLOR = { nueva: "#dc2626", contactada: "#b45309", convertida: "#15803d", descartada: "#64748b" };
const wa = c => { const n = String(c || "").replace(/\D/g, ""); return n.length >= 10 ? `https://wa.me/${n.length === 10 ? "57" + n : n}` : ""; };
const btn = { border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 700, color: "#1e293b", cursor: "pointer", textDecoration: "none" };

export default function CotizacionesWeb({ lista, user }) {
  const [ver, setVer] = useState("nueva");
  const marcar = async (c, estado) => {
    try { await updateDoc(doc(db, "cotizacionesWeb", c.id), { estado, atendidaPor: user.name, atendidaTs: Date.now() }); }
    catch (e) { alert("No se pudo guardar: " + mensajeError(e)); }
  };
  const vistas = lista.filter(c => ver === "todas" || (c.estado || "nueva") === ver).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  return (
    <div>
      <h2 style={{ margin: "0 0 4px", fontSize: 20 }}>Cotizaciones de la web</h2>
      <p style={{ margin: "0 0 14px", color: "#64748b", fontSize: 13 }}>De clientes con cuenta. Las de visitantes sin cuenta llegan por el chat o por WhatsApp.</p>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
        {["nueva", "contactada", "convertida", "descartada", "todas"].map(e => (
          <button key={e} aria-pressed={ver === e} onClick={() => setVer(e)} style={{ ...btn, ...(ver === e ? { background: "#1e293b", color: "#fff", borderColor: "#1e293b" } : {}) }}>
            {ESTADOS[e] || "Todas"} ({lista.filter(c => e === "todas" || (c.estado || "nueva") === e).length})
          </button>
        ))}
      </div>
      {!vistas.length && <p style={{ color: "#94a3b8", textAlign: "center", padding: "40px 0" }}>No hay cotizaciones en este estado.</p>}
      {vistas.map(c => (
        <div key={c.id} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <b>{c.nombre || "Sin nombre"} · COT-{c.id.slice(0, 6).toUpperCase()}</b>
            <span style={{ fontWeight: 800, color: COLOR[c.estado || "nueva"] }}>{ESTADOS[c.estado || "nueva"]}</span>
          </div>
          <div style={{ fontSize: 13, color: "#64748b", marginTop: 4 }}>{[new Date(c.ts).toLocaleString("es-CO"), c.celular, c.email, c.atendidaPor && `Atiende: ${c.atendidaPor}`].filter(Boolean).join(" · ")}</div>
          <pre style={{ whiteSpace: "pre-wrap", fontFamily: "inherit", fontSize: 14, background: "#f8fafc", borderRadius: 8, padding: 10 }}>{c.texto}</pre>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {wa(c.celular) && <a style={btn} href={wa(c.celular)} target="_blank" rel="noreferrer">WhatsApp</a>}
            {Object.keys(ESTADOS).filter(e => e !== "nueva" && e !== (c.estado || "nueva")).map(e => <button key={e} style={btn} onClick={() => marcar(c, e)}>{e === "contactada" ? "Yo la atiendo" : `Marcar ${ESTADOS[e].toLowerCase()}`}</button>)}
          </div>
        </div>
      ))}
    </div>
  );
}
