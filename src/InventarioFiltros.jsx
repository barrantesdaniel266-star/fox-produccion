// Filtros con fotos del Inventario del sistema: la misma lógica y las mismas imágenes que la web.
import React from "react";
import { ficha } from "./web/catalogo.js";
import { COLORES_PVC, colorDe, slugColor } from "./colores.js";

const F = n => `/web/img/cat/${n}.jpg`;
// Solo categorías con foto real; las demás se muestran con su nombre.
const FOTO = { "Malla Eslabonada": F("p-eslabonada"), "Malla PVC": F("p-pvc"), "Malla": F("p-gallinero"), "Postes": F("p-poste-tubos"), "Tubos": F("p-tubos"), "Alambre de Púas": F("p-puas"), "Cable": F("c-cables") };
const CLAVES = ["Color", "Calibre", "Hueco", "Altura", "Diámetro", "Largo"];

export function datosInv(p) {
  const d = Object.fromEntries(ficha(p));
  if (colorDe(p)) d.Color = colorDe(p);
  const hueco = !d.Hueco && p.derivado && (String(p.medida || "").match(/Ab ([^·]+)/) || [])[1];   // lo producido guarda el hueco en la medida
  if (hueco) d.Hueco = hueco.trim();
  return d;
}
export const pasaFiltros = (p, fil) => { const d = datosInv(p); return Object.entries(fil).every(([k, v]) => !v || d[k] === v); };

const chip = on => ({ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 36, padding: "0 14px", borderRadius: 999, border: `1.5px solid ${on ? "#1e293b" : "#e2e8f0"}`, background: on ? "#1e293b" : "#f8fafc", color: on ? "#fff" : "#475569", fontSize: 13, fontWeight: 600, cursor: "pointer" });

export default function InventarioFiltros({ items, cats, cat, setCat, fil, setFil, nombre }) {
  const deCat = items.filter(p => cat === "Todas" || (p.categoria || "Otro") === cat);
  const grupos = cat === "Todas" ? [] : CLAVES.map(k => [k, [...new Set(deCat.map(p => datosInv(p)[k]).filter(Boolean))].sort((a, b) => parseFloat(a) - parseFloat(b) || a.localeCompare(b))]).filter(g => g[1].length > 1);
  const foto = cat === "Malla PVC" && fil.Color ? `/web/img/pvc/${slugColor(fil.Color)}.jpg` : null;   // la foto grande solo donde cambia con el color; en las demás repetiría la del botón
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(112px,1fr))", gap: 8, marginBottom: 12 }} role="group" aria-label="Categoría">
        {cats.map(c => {
          const on = c === cat, n = c === "Todas" ? items.length : items.filter(p => (p.categoria || "Otro") === c).length;
          return (
            <button key={c} type="button" aria-pressed={on} onClick={() => { setCat(c); setFil({}); }} style={{ display: "flex", flexDirection: "column", padding: 0, overflow: "hidden", textAlign: "left", cursor: "pointer", borderRadius: 12, border: `2px solid ${on ? "#E8262A" : "#e2e8f0"}`, background: "#fff" }}>
              {FOTO[c] ? <img src={FOTO[c]} alt="" loading="lazy" style={{ width: "100%", height: 72, objectFit: "cover" }} /> : <span style={{ height: 72, display: "grid", placeItems: "center", background: "#f1f5f9", color: "#94a3b8", fontSize: 24, fontWeight: 900 }}>{c === "Todas" ? "∑" : nombre(c).slice(0, 1)}</span>}
              <span style={{ padding: "6px 8px", fontSize: 12, fontWeight: 700, color: "#1e293b", lineHeight: 1.2 }}>{nombre(c)}<br /><span style={{ fontWeight: 500, color: "#94a3b8" }}>{n}</span></span>
            </button>
          );
        })}
      </div>
      {grupos.length > 0 && (
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start" }}>
          {foto && <img src={foto} alt={`${nombre(cat)}${fil.Color ? " " + fil.Color.toLowerCase() : ""}`} style={{ width: 220, maxWidth: "100%", aspectRatio: "4/3", objectFit: "cover", borderRadius: 12 }} />}
          <div style={{ flex: 1, minWidth: 240, display: "grid", gap: 8 }}>
            {grupos.map(([k, ops]) => (
              <div key={k} style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }} role="group" aria-label={k}>
                <span style={{ minWidth: 70, fontSize: 13, fontWeight: 700, color: "#64748b" }}>{k}</span>
                {ops.map(o => {
                  const hex = k === "Color" && COLORES_PVC.find(c => c[0] === o)?.[1];
                  return <button key={o} type="button" aria-pressed={fil[k] === o} onClick={() => setFil(x => ({ ...x, [k]: x[k] === o ? "" : o }))} style={chip(fil[k] === o)}>{hex && <i style={{ width: 12, height: 12, borderRadius: "50%", background: hex, border: "1px solid #94a3b8" }} />}{o}</button>;
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
