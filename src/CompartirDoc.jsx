import React, { useState, useEffect, useRef } from "react";
import { nombreArchivo, mensajeWhatsApp, telWa, prepararPdf, descargar, compartirNativo, puedeCompartirNativo, abrirWhatsApp, copiarTexto, imprimir } from "./compartirDoc.js";

const ROJO = "#E13E30", NEGRO = "#231f20";

// Compartir una cotización o remisión: vista previa del PDF y acciones (descargar, WhatsApp, copiar mensaje, imprimir).
// Props: doc (documento Fox), htmlDoc (buildDocHtml(doc)), empresa ({nombre,email}), cop (formato moneda), onClose, Modal (modal del sistema).
export default function CompartirDoc({ doc, htmlDoc, empresa, cop, onClose, Modal }) {
  const esRem = doc.tipo === "remision";
  const [pdf, setPdf] = useState(null);
  const [vista, setVista] = useState("");
  const [fallo, setFallo] = useState("");
  const [aviso, setAviso] = useState(null); // { ok, txt }
  const [ocupado, setOcupado] = useState("");
  const urlRef = useRef("");

  const nombre = nombreArchivo(doc);
  const texto = mensajeWhatsApp(doc, empresa, cop);
  const tel = telWa(doc.cliente?.telefono);
  const listo = !!pdf;

  useEffect(() => {
    let vivo = true;
    setPdf(null); setVista(""); setFallo("");
    prepararPdf(htmlDoc).then(r => {
      if (!vivo) { URL.revokeObjectURL(r.vistaUrl); return; }
      urlRef.current = r.vistaUrl; setPdf(r.pdfBlob); setVista(r.vistaUrl);
    }).catch(e => { if (vivo) setFallo((e && e.message) || "No se pudo preparar el PDF. Usa Imprimir como alternativa."); });
    return () => { vivo = false; if (urlRef.current) URL.revokeObjectURL(urlRef.current); urlRef.current = ""; };
  }, [htmlDoc]);

  const mostrar = (ok, txt) => setAviso({ ok, txt });

  const bajar = () => { descargar(pdf, nombre); mostrar(true, `PDF descargado: ${nombre}`); };
  const whatsapp = async () => {
    setOcupado("wa"); setAviso(null);
    try {
      const r = puedeCompartirNativo(pdf, nombre) ? await compartirNativo(pdf, nombre, texto, `${esRem ? "Remisión" : "Cotización"} N° ${doc.numero || ""}`) : "no-soportado";
      if (r === "ok") mostrar(true, "Listo: elige el chat en WhatsApp y envía.");
      else if (r === "no-soportado") {
        descargar(pdf, nombre);
        abrirWhatsApp(doc.cliente?.telefono, texto);
        mostrar(true, `Se abrió el chat con el mensaje listo y se descargó «${nombre}». Adjúntalo con el clip.${tel ? "" : " El cliente no tiene un celular válido: elige el chat al enviar."}`);
      }
    } catch (e) { mostrar(false, "No se pudo abrir WhatsApp: " + ((e && e.message) || e)); }
    setOcupado("");
  };
  const copiar = async () => {
    const ok = await copiarTexto(texto);
    mostrar(ok, ok ? "Mensaje copiado. Pégalo en el chat del cliente." : "No se pudo copiar el mensaje. Selecciónalo y cópialo a mano.");
  };
  const imp = () => { if (!imprimir(htmlDoc)) mostrar(false, "El navegador bloqueó la ventana. Permite ventanas emergentes para imprimir."); };

  const btn = (bg, color, borde, activo = true) => ({ display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", minHeight: 48, padding: "12px 16px", borderRadius: 12, border: `1.5px solid ${borde}`, background: bg, color, cursor: activo ? "pointer" : "not-allowed", fontSize: 15, fontWeight: 800, opacity: activo ? 1 : .55 });
  const sub = { display: "block", fontSize: 12.5, fontWeight: 500, opacity: .85, marginTop: 1 };

  return (
    <Modal title={`Compartir ${esRem ? "remisión" : "cotización"} N° ${doc.numero || ""}`} onClose={onClose} maxWidth={760}>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 240px", maxWidth: 300, margin: "0 auto" }}>
          <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden", background: "#f8fafc", aspectRatio: "816 / 1056", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 14px rgba(0,0,0,.12)" }}>
            {vista ? <img src={vista} alt="Vista previa del PDF" style={{ width: "100%", display: "block" }} />
              : <div style={{ color: fallo ? "#b91c1c" : "#64748b", fontSize: 14, padding: 16, textAlign: "center" }}>{fallo || "Preparando el PDF…"}</div>}
          </div>
        </div>

        <div style={{ flex: "1 1 280px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ marginBottom: 2 }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: NEGRO }}>{doc.cliente?.nombre || "-"}</div>
            <div style={{ fontSize: 13.5, color: "#64748b" }}>{(doc.items || []).length} ítem(s) · <b style={{ color: NEGRO }}>{cop(doc.total)}</b></div>
          </div>

          <button disabled={!listo} onClick={bajar} style={btn(ROJO, "#fff", ROJO, listo)}>
            <span style={{ fontSize: 22 }}>⬇</span><span>{listo ? "Descargar PDF" : "Preparando…"}<span style={sub}>{nombre}</span></span>
          </button>
          <button disabled={!listo || !!ocupado} onClick={whatsapp} style={btn("#f0fdf4", "#15803d", "#86efac", listo && !ocupado)}>
            <span style={{ fontSize: 22 }}>💬</span><span>{ocupado === "wa" ? "Abriendo WhatsApp…" : "Enviar por WhatsApp"}<span style={sub}>{tel ? `Al cliente · ${doc.cliente.telefono}` : "Sin celular válido: eliges el chat al enviar"}</span></span>
          </button>
          <button onClick={copiar} style={btn("#fff", NEGRO, "#cbd5e1")}>
            <span style={{ fontSize: 22 }}>📋</span><span>Copiar mensaje<span style={sub}>Texto listo para pegar en WhatsApp</span></span>
          </button>
          <button onClick={imp} style={btn("#fff", NEGRO, "#cbd5e1")}>
            <span style={{ fontSize: 22 }}>🖨</span><span>Imprimir<span style={sub}>Abre la ventana de impresión</span></span>
          </button>

          {aviso && <div role="status" style={{ background: aviso.ok ? "#f0fdf4" : "#fef2f2", border: `1px solid ${aviso.ok ? "#86efac" : "#fecaca"}`, color: aviso.ok ? "#166534" : "#b91c1c", borderRadius: 10, padding: "9px 12px", fontSize: 13.5 }}>{aviso.ok ? "✓ " : "⚠ "}{aviso.txt}</div>}
        </div>
      </div>
    </Modal>
  );
}
