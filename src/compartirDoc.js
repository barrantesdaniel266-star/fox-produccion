// Compartir documentos (cotización / remisión) de Fox: PDF generado en el navegador, WhatsApp, copiar e imprimir.
// Funciones puras y autocontenidas: reciben por parámetro todo lo que necesitan (no importan App.jsx).
// El PDF se arma sin librerías: se dibuja el HTML del documento, se convierte en imagen JPEG y se empaqueta como PDF.

const ANCHO = 816;   // ancho de la página carta a 96 dpi
const ALTO_MIN = 1056;
const MARGEN = 45;   // ~12 mm, igual que @page del documento impreso

const soloDigitos = s => String(s == null ? "" : s).replace(/\D/g, "");

// Ej.: Cotizacion-1042-900123456-Fox.pdf (documento del cliente; si no tiene, su primer nombre)
export function nombreArchivo(doc) {
  const c = (doc && doc.cliente) || {};
  const tipo = doc && doc.tipo === "remision" ? "Remision" : "Cotizacion";
  const cli = soloDigitos(c.docNumero) || String(c.nombre || "").trim().split(/\s+/)[0];
  const base = [tipo, doc && doc.numero, cli, "Fox"].filter(Boolean).join("-").replace(/[^\w.\-]+/g, "");
  return base + ".pdf";
}

// Número listo para wa.me: dígitos con indicativo 57. Devuelve "" si no es un celular/fijo colombiano válido.
export function telWa(telefono) {
  let n = soloDigitos(telefono).replace(/^00/, "");
  if (n.length === 11 && n.startsWith("0")) n = n.slice(1);
  if (n.length === 10) n = "57" + n;
  return n.length === 12 && n.startsWith("57") ? n : "";
}

// Mensaje de WhatsApp. Solo emojis estándar (sin selector U+FE0F) para que se vean igual en celular y WhatsApp Web.
export function mensajeWhatsApp(doc, empresa, cop) {
  const d = doc || {};
  const emp = empresa || {};
  const fmt = typeof cop === "function" ? cop : (n => String(n));
  const esRem = d.tipo === "remision";
  const c = d.cliente || {};
  const primero = String(c.nombre || "").trim().split(/\s+/)[0];
  const atiende = String(d.atendioNombre || d.creadoPorNombre || "").trim().split(/\s+/)[0];
  const lineas = (d.items || []).map(i => {
    const vt = i.valorTotal != null ? i.valorTotal : (Number(i.cantidad) || 0) * (Number(i.valorUnit) || 0);
    const det = [i.cantidad, i.unidad, String(i.descripcion || "").trim()].filter(x => x !== undefined && x !== null && x !== "").join(" ");
    return `🔹 ${det}\n      ${fmt(vt)}`;
  }).join("\n");
  const saludo = `Hola${primero ? " " + primero : ""} 👋${atiende ? ` Soy ${atiende}` : ""} de ${emp.nombre || "Fox"}`;
  const cierre = emp.email ? `\n\n📧 ${emp.email}` : "";
  if (esRem) {
    const debe = Number(d.saldo) || 0;
    return `${saludo}\n\n🎉 ¡Gracias por tu compra!\nAquí está tu remisión N° ${d.numero || ""}:\n\n${lineas}\n\n💰 Total: ${fmt(d.total)}\n`
      + (debe > 0 ? `✅ Abonado: ${fmt(d.abono)}\n⏳ Saldo pendiente: ${fmt(debe)}\n` : "✅ Pagada en su totalidad\n")
      + `\n📎 Te envío el PDF con el detalle.${cierre}`;
  }
  return `${saludo}\n\nAquí está tu cotización N° ${d.numero || ""} 📋\n\n${lineas}\n\n💰 Total: ${fmt(d.total)}\n📅 Válida por 15 días\n\n📎 Te envío el PDF con todo el detalle.\n\n¿Te la separo? Respóndeme por aquí y la dejamos lista 🙌${cierre}`;
}

// ═══ PDF EN EL NAVEGADOR ═════════════════════════════════════
const aDataUrl = async url => {
  const b = await (await fetch(url)).blob();
  return new Promise((ok, mal) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = mal; fr.readAsDataURL(b); });
};
const cargarImagen = src => new Promise((ok, mal) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => mal(new Error("No se pudo dibujar el documento"));
  im.src = src;
});

// Dibuja el HTML del documento y devuelve { jpeg: Uint8Array, w, h, blob } (2.5x de resolución)
async function htmlEnImagen(htmlDoc) {
  const parsed = new DOMParser().parseFromString(String(htmlDoc || ""), "text/html");
  parsed.querySelectorAll("script").forEach(s => s.remove());
  parsed.querySelectorAll("*").forEach(el => [...el.attributes].forEach(a => { if (/^on/i.test(a.name)) el.removeAttribute(a.name); }));
  // Una imagen SVG no carga recursos externos: se incrustan los logos como data URL (si falla, se omite)
  await Promise.all([...parsed.querySelectorAll("img")].map(async im => {
    const src = im.getAttribute("src");
    if (!src || src.startsWith("data:")) return;
    try { im.setAttribute("src", await aDataUrl(src)); } catch { im.removeAttribute("src"); im.style.display = "none"; }
  }));
  const css = [...parsed.querySelectorAll("style")].map(s => s.textContent).join("\n")
    .replace(/(^|[\s,}])body\s*\{/g, "$1.fox-pg{")
    .replace(/@page[^{]*\{[^}]*\}/g, "");
  const host = document.createElement("div");
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${ANCHO}px;pointer-events:none`;
  host.innerHTML = `<div><style>*{box-sizing:border-box}.fox-pg{width:${ANCHO}px;min-height:${ALTO_MIN}px;background:#fff;color:#111;padding:${MARGEN}px}${css}</style><div class="fox-pg">${parsed.body.innerHTML}</div></div>`;
  document.body.appendChild(host);
  try {
    const pg = host.querySelector(".fox-pg");
    const w = ANCHO, h = Math.max(ALTO_MIN, Math.ceil(pg.scrollHeight));
    const xhtml = new XMLSerializer().serializeToString(host.firstElementChild);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject x="0" y="0" width="${w}" height="${h}">${xhtml}</foreignObject></svg>`;
    const img = await cargarImagen("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg));
    const esc = 2.5, cv = document.createElement("canvas");
    cv.width = Math.round(w * esc); cv.height = Math.round(h * esc);
    const cx = cv.getContext("2d");
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);
    cx.drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise((ok, mal) => cv.toBlob(b => b ? ok(b) : mal(new Error("No se pudo crear la imagen")), "image/jpeg", 0.95));
    return { jpeg: new Uint8Array(await blob.arrayBuffer()), w: cv.width, h: cv.height, blob };
  } finally { host.remove(); }
}

// PDF mínimo de una página (ancho carta, alto según el contenido) con el JPEG a pantalla completa
function pdfDeJpeg(jpeg, w, h) {
  const enc = new TextEncoder();
  const pw = 612, ph = +(pw * h / w).toFixed(2);
  const partes = []; const offsets = []; let largo = 0;
  const add = x => { const u = typeof x === "string" ? enc.encode(x) : x; partes.push(u); largo += u.length; };
  const obj = (n, cuerpo) => { offsets[n] = largo; add(`${n} 0 obj\n`); cuerpo.forEach(add); add("\nendobj\n"); };
  add("%PDF-1.4\n%âãÏÓ\n");
  obj(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  obj(2, ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"]);
  obj(3, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`]);
  obj(4, [`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream"]);
  const cont = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
  obj(5, [`<< /Length ${cont.length} >>\nstream\n${cont}\nendstream`]);
  const xref = largo;
  let x = "xref\n0 6\n0000000000 65535 f \n";
  for (let n = 1; n <= 5; n++) x += String(offsets[n]).padStart(10, "0") + " 00000 n \n";
  add(x + `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(partes, { type: "application/pdf" });
}

// Dibuja el documento una sola vez. vistaUrl es un object URL (JPEG): quien lo use debe llamar URL.revokeObjectURL.
export async function prepararPdf(htmlDoc) {
  const { jpeg, w, h, blob } = await htmlEnImagen(htmlDoc);
  return { pdfBlob: pdfDeJpeg(jpeg, w, h), vistaUrl: URL.createObjectURL(blob) };
}

// ═══ ACCIONES ════════════════════════════════════════════════
export function descargar(blob, nombre) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// ¿El navegador puede adjuntar el PDF en el menú «Compartir» del sistema?
export function puedeCompartirNativo(pdfBlob, nombre) {
  try {
    if (typeof navigator === "undefined" || !navigator.share || !navigator.canShare) return false;
    return !!navigator.canShare({ files: [new File([pdfBlob], nombre, { type: "application/pdf" })] });
  } catch { return false; }
}

// Menú «Compartir» del sistema con el PDF adjunto y el texto. Devuelve "ok" | "cancelado" | "no-soportado".
export async function compartirNativo(pdfBlob, nombre, texto, titulo) {
  if (!puedeCompartirNativo(pdfBlob, nombre)) return "no-soportado";
  try {
    await navigator.share({ files: [new File([pdfBlob], nombre, { type: "application/pdf" })], text: texto, title: titulo || nombre });
    return "ok";
  } catch (e) {
    return e && e.name === "AbortError" ? "cancelado" : "no-soportado";
  }
}

// Abre el chat de WhatsApp (del cliente si hay teléfono válido) con el mensaje escrito. Devuelve la URL usada.
export function abrirWhatsApp(telefono, texto) {
  const tel = telWa(telefono);
  const url = `https://api.whatsapp.com/send?${tel ? `phone=${tel}&` : ""}text=${encodeURIComponent(texto || "")}`;
  if (!window.open(url, "_blank", "noopener")) window.location.href = url;
  return url;
}

// Copia al portapapeles, con respaldo para navegadores/contextos que bloquean la API moderna
export async function copiarTexto(txt) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(txt); return true; } } catch { /* sigue al respaldo */ }
  const ta = document.createElement("textarea");
  ta.value = txt; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
  document.body.appendChild(ta); ta.focus(); ta.select();
  try { ta.setSelectionRange(0, txt.length); } catch { /* ignora */ }
  let ok = false;
  try { ok = document.execCommand("copy"); } catch { ok = false; }
  document.body.removeChild(ta);
  return ok;
}

// Imprime el HTML del documento en una ventana nueva. Devuelve false si el navegador bloqueó la ventana.
export function imprimir(htmlDoc) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open(); w.document.write(htmlDoc); w.document.close();
  return true;
}
