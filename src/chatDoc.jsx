import React from "react";
import { cop, TZ } from "./chatComun.jsx";
import { norm } from "./buscador.js";

// Documento (cotización / remisión) dentro del chat. El cliente NO puede leer `remisiones`,
// así que el mensaje lleva una copia mínima y segura: número, tipo, total, fecha, nombre del
// cliente y líneas con cantidad y valor. Nunca costos, precio mínimo, abonos, saldos ni retenciones.
export const snapshotDoc = d => ({
  id: String(d.id || "").slice(0, 60),
  tipo: d.tipo === "remision" ? "remision" : "cotizacion",
  numero: String(d.numero == null ? "" : d.numero).slice(0, 20),
  total: Math.round(Number(d.total) || 0),
  ts: Number(d.timestamp) || 0,
  cliente: String(d.cliente?.nombre || "").slice(0, 80),
  nItems: (d.items || []).length,
  items: (d.items || []).slice(0, 12).map(i => ({
    n: String(i.descripcion || i.nombre || "").slice(0, 100),
    c: Number(i.cantidad) || 0,
    u: String(i.unidad || "").slice(0, 12),
    v: Math.round(i.valorTotal != null ? Number(i.valorTotal) || 0 : (Number(i.cantidad) || 0) * (Number(i.valorUnit) || 0)),
  })),
});
export const tipoDoc = d => d.tipo === "remision" ? "Venta · Remisión" : "Cotización";
export const textoDoc = s => `📄 ${tipoDoc(s)} N° ${s.numero} · ${cop(s.total)}`;
const fechaDoc = ts => ts ? new Date(ts).toLocaleDateString("es-CO", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" }) : "";
export const ultimos10 = v => String(v || "").replace(/\D/g, "").slice(-10);
export const mismoCliente = (d, nombre, tel) => {
  const dn = norm(d.cliente?.nombre).trim(), n = norm(nombre).trim();
  const dt = ultimos10(d.cliente?.telefono), t = ultimos10(tel);
  return (!!dn && dn === n) || (dt.length >= 7 && dt === t);
};

// Tarjeta que ve el cliente (y el equipo) dentro del chat
export function TarjetaDoc({ d, color = "#E13E30" }) {
  if (!d) return null;
  return (
    <div className="fxc-doc">
      <div className="fxc-doc-top"><span style={{ background: d.tipo === "remision" ? "#231f20" : color }}>{tipoDoc(d)}</span><b>N° {d.numero}</b></div>
      <div className="fxc-doc-tot" style={{ color }}>{cop(d.total)}</div>
      <div className="fxc-doc-met">{[fechaDoc(d.ts), d.cliente].filter(Boolean).join(" · ")}</div>
      {d.items?.length > 0 && (
        <details>
          <summary>Ver detalle ({d.nItems || d.items.length})</summary>
          {d.items.map((i, k) => <div key={k} className="fxc-doc-it"><span>{[i.c, i.u, i.n].filter(x => x !== "" && x !== 0).join(" ")}</span><b>{cop(i.v)}</b></div>)}
          {(d.nItems || 0) > d.items.length && <div className="fxc-doc-it"><span>… y {d.nItems - d.items.length} más</span></div>}
        </details>
      )}
    </div>
  );
}
