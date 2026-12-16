import React from "react";

// Utilidades compartidas por el chat del cliente (web) y la bandeja del sistema.
export const TZ = "America/Bogota";
export const soloHora = ts => new Date(ts).toLocaleTimeString("es-CO", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
export const horaLarga = ts => new Date(ts).toLocaleString("es-CO", { timeZone: TZ, day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
export const diaTxt = ts => {
  const k = x => x.toLocaleDateString("es-CO", { timeZone: TZ });
  const d = new Date(ts), h = new Date();
  return k(d) === k(h) ? "Hoy" : k(d) === k(new Date(h - 864e5)) ? "Ayer" : d.toLocaleDateString("es-CO", { timeZone: TZ, day: "numeric", month: "long" });
};
export const cop = n => "$" + Math.round(Number(n) || 0).toLocaleString("es-CO");
export const durMin = ms => { const m = Math.max(0, Math.round(ms / 60000)); if (m < 1) return `${Math.max(1, Math.round(ms / 1000))} s`; if (m < 60) return `${m} min`; return `${Math.floor(m / 60)} h ${m % 60} min`; };

// Mensajes con separador de día: [{sep, k} | mensaje]
export const conDias = msgs => {
  const filas = []; let prev = "";
  msgs.forEach(m => { const d = diaTxt(m.ts); if (d !== prev) { filas.push({ sep: d, k: "d" + m.ts }); prev = d; } filas.push(m); });
  return filas;
};

// Aviso sonoro corto (sin archivos). Falla en silencio si el navegador lo bloquea.
let ctx;
export const sonar = () => {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = 880; g.gain.value = 0.0001;
    o.connect(g); g.connect(ctx.destination);
    const t = ctx.currentTime;
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1175, t + 0.12);
    o.start(t); o.stop(t + 0.32);
  } catch {}
};

const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]])/g;
const hostDe = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

// Texto con enlaces clicables y una vista previa (dominio) del primer enlace
export function TextoEnlaces({ texto, oscuro }) {
  const partes = String(texto || "").split(URL_RE);
  const urls = partes.filter((_, i) => i % 2 === 1);
  return (
    <>
      {partes.map((p, i) => i % 2 === 1
        ? <a key={i} href={p} target="_blank" rel="noreferrer noopener" style={{ color: "inherit", textDecoration: "underline", wordBreak: "break-all" }}>{p}</a>
        : <React.Fragment key={i}>{p}</React.Fragment>)}
      {urls[0] && (
        <a href={urls[0]} target="_blank" rel="noreferrer noopener" className="fxc-prev" style={{ background: oscuro ? "rgba(255,255,255,.18)" : "#f1f5f9", color: "inherit" }}>
          <span aria-hidden="true">🔗</span><span><b>{hostDe(urls[0])}</b><small>Abrir enlace</small></span>
        </a>
      )}
    </>
  );
}

// Tarjeta de producto enviada por una asesora (mensaje tipo "producto")
export function TarjetaProducto({ p, color = "#E13E30" }) {
  if (!p) return null;
  return (
    <div className="fxc-prod">
      {p.imagen && /^https?:\/\//.test(p.imagen) && <img src={p.imagen} alt={p.nombre} loading="lazy" />}
      <div>
        <b>{p.nombre}</b>
        {p.detalle && <span>{p.detalle}</span>}
        {Number(p.precio) > 0 && <strong style={{ color }}>{cop(p.precio)}</strong>}
      </div>
    </div>
  );
}

// Estilos del chat (móvil: hoja a pantalla completa, controles de 44 px, campos de 16 px para que iOS no haga zoom)
export const ESTILOS_CHAT = `
.fxc-prev{display:flex;gap:8px;align-items:center;margin-top:6px;padding:8px 10px;border-radius:10px;text-decoration:none;font-size:13px}
.fxc-prev b{display:block}.fxc-prev small{opacity:.7;font-size:11px}
.fxc-prod{display:flex;gap:10px;align-items:center;background:#fff;color:#231f20;border-radius:10px;padding:8px;min-width:200px}
.fxc-prod img{width:56px;height:56px;object-fit:cover;border-radius:8px;flex:none}
.fxc-prod b{display:block;font-size:14px}.fxc-prod span{display:block;font-size:12px;color:#64748b}.fxc-prod strong{font-size:14px}
.fxc-doc{background:#fff;color:#231f20;border-radius:10px;padding:10px;min-width:220px;border:1px solid #e2e8f0}
.fxc-doc-top{display:flex;gap:8px;align-items:center;font-size:13px}.fxc-doc-top span{color:#fff;border-radius:999px;padding:1px 10px;font-size:11.5px;font-weight:800}
.fxc-doc-tot{font-size:20px;font-weight:800;margin:4px 0 0}.fxc-doc-met{font-size:12px;color:#64748b}
.fxc-doc details{margin-top:6px;font-size:12.5px}.fxc-doc summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:700;color:#475569}
.fxc-doc-it{display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-top:1px solid #f1f5f9}.fxc-doc-it b{white-space:nowrap}
.fxc-dia{align-self:center;font-size:11.5px;font-weight:700;color:#475569;background:#e2e8f0;border-radius:999px;padding:2px 12px}
.fxc-msg{max-width:85%;border-radius:14px;padding:8px 12px;font-size:14.5px;line-height:1.35;white-space:pre-wrap;word-break:break-word;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.fxc-msg time{display:block;font-size:10.5px;opacity:.65;text-align:right;margin-top:2px}
.fxc-msg small{display:block;font-size:11px;font-weight:700;opacity:.7;margin-bottom:2px}
.fxc-reint{background:none;border:none;color:inherit;text-decoration:underline;font-weight:700;cursor:pointer;min-height:44px;padding:0 6px;font-size:12px}
.fxc-btn{min-height:44px;min-width:44px;border-radius:10px;border:none;font-weight:700;cursor:pointer;font-size:15px}
.fxc-btn:disabled{opacity:.5;cursor:default}
.fxc-in{border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px;font-size:16px;font-family:inherit;outline:none;box-sizing:border-box;min-height:44px}
.fxc-in:focus{border-color:#E13E30}
.fxc-chip{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;font-size:14px;font-weight:600;cursor:pointer;color:#231f20}
@keyframes fxc-par{50%{background:#fef2f2}}
.fxc-flash{animation:fxc-par 1.4s infinite}
@media(max-width:600px){
 .fxc-ventana{inset:0 !important;width:100% !important;height:100% !important;border-radius:0 !important}
}
`;
