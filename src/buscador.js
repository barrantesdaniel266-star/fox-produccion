// MOTOR DE BÚSQUEDA (sin dependencias, corre en el navegador). Lo usan el sistema y la web de Fox.
// - Ignora mayúsculas y tildes, singular/plural y separadores («sm 58» = «sm-58» = «SM58»).
// - Entiende sinónimos del oficio (parlante = bafle = cabina, micrófono = mic, tornamesa = giradiscos…).
// - Tolera errores de dedo (edición de 1 o 2 letras) y busca por inicio de palabra, no solo palabra completa.
// - Ordena por relevancia con peso por campo (referencia y nombre pesan más que la categoría).
// - Si no hay coincidencia con TODAS las palabras, devuelve las que coinciden con la mayoría (marcadas «parcial»).

export const norm = s => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Singular simple en español: microfonos → microfono, altavoces → altavoz
const raiz = w => {
  if (w.length > 4 && w.endsWith("ces")) return w.slice(0, -3) + "z";
  if (w.length > 4 && w.endsWith("es") && /[^aeiou]es$/.test(w) && !/(ie|oi)es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s")) return w.slice(0, -1);
  return w;
};
const palabras = t => (norm(t).match(/[a-z0-9ñ]+/g) || []);
const compacto = t => norm(t).replace(/[^a-z0-9ñ]/g, "");

// Grupos de sinónimos del oficio (ya sin tildes y en singular)
const GRUPOS = [
  ["malla", "mallas", "cerramiento", "cerca", "cercado"],
  ["alambre", "alambron", "hilo", "filamento"],
  ["galvanizado", "galv", "zincado", "galva"],
  ["pvc", "plastificado", "recubierto", "forrado"],
  ["eslabonada", "eslabon", "ciclon", "cadena"],
  ["ondulada", "onda", "corrugada"],
  ["electrosoldada", "soldada", "electro", "armex"],
  ["gavion", "gaviones", "canasta", "colchoneta"],
  ["puas", "pua", "razor", "concertina"],
  ["poste", "tubo", "parante", "columna", "pilar"],
  ["tensor", "templador", "tensora"],
  ["rollo", "bobina", "carrete"],
  ["calibre", "cal", "cb", "calib"],
  ["gallinero", "aviar", "hexagonal", "doble torsion"],
  ["quemado", "recocido", "negro"],
  ["cotizacion", "cotiz", "presupuesto", "proforma"],
  ["remision", "remisiones", "factura", "venta"],
  ["orden", "pedido", "ot"],
];
const SIN = new Map();
GRUPOS.forEach(g => { const rs = g.map(w => raiz(norm(w))); rs.forEach(w => { SIN.set(w, [...new Set([...(SIN.get(w) || []), ...rs.filter(x => x !== w)])]); }); });

// Distancia de edición con transposición (Damerau-Levenshtein), con corte por límite
function dist(a, b, lim) {
  if (a === b) return 0;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > lim) return lim + 1;
  let p2 = null, p1 = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i++) {
    const c = [i];
    let min = i;
    for (let j = 1; j <= lb; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(p1[j] + 1, c[j - 1] + 1, p1[j - 1] + costo);
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      c[j] = v; if (v < min) min = v;
    }
    if (min > lim) return lim + 1;
    p2 = p1; p1 = c;
  }
  return p1[lb];
}
const limiteTipos = len => (len >= 8 ? 2 : len >= 5 ? 1 : len === 4 ? 1 : 0);

// ── Índice ──────────────────────────────────────────────────
// campos: [{ id, peso, get: item => texto | [texto…] }]
export function crearIndice(items, campos) {
  const docs = (items || []).map(item => {
    const f = campos.map(c => {
      const v = c.get(item);
      const raw = Array.isArray(v) ? v.filter(x => x != null && x !== "").join(" ") : String(v == null ? "" : v);
      const ws = palabras(raw);
      return { peso: c.peso, ws, rs: ws.map(raiz), cp: compacto(raw), n: norm(raw).trim() };
    });
    return { item, f };
  });
  return { docs, campos };
}

// Puntaje de UNA palabra de la consulta contra un campo (0 = no coincide)
function puntoPalabra(q, f, difuso) {
  let mejor = 0;
  const { ws, rs } = f;
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i], r = rs[i];
    let p = 0;
    if (w === q.t || r === q.r) p = 10;
    else if (q.t.length >= 2 && (w.startsWith(q.t) || r.startsWith(q.r))) p = 8 - Math.min(2, (w.length - q.t.length) * 0.15);
    else if (q.t.length >= 3 && w.includes(q.t)) p = 4;
    else if (q.sin.length) {
      for (const s of q.sin) { if (w === s || r === s) { p = Math.max(p, 6.5); break; } if (s.length >= 3 && w.startsWith(s)) p = Math.max(p, 5); }
    }
    if (!p && difuso) {
      const lim = /[0-9]/.test(q.t) ? 0 : limiteTipos(q.t.length);
      if (lim) {
        // Las palabras se repiten mucho entre productos: la distancia se calcula una sola vez por palabra distinta
        const memo = q.memo || (q.memo = new Map());
        let d = memo.get(w);
        if (d === undefined) { d = Math.min(dist(q.t, w, lim), dist(q.r, r, lim), w.length > q.t.length ? dist(q.t, w.slice(0, q.t.length), lim) : 9); memo.set(w, d); }
        if (d <= lim) p = 3.2 - d * 0.6;
      }
    }
    if (p > mejor) mejor = p;
    if (mejor === 10) break;
  }
  // «sm58» frente a «SM 58», «xlr3m» frente a «XLR 3M»: comparación sin separadores
  if (mejor < 4 && q.t.length >= 3 && f.cp.includes(q.t)) mejor = Math.max(mejor, 4.2);
  return mejor;
}

const prepararConsulta = texto => {
  const base = palabras(texto);
  // «sm 58», «at lp 120», «x 32»: letras seguidas de números se juntan como una sola referencia (sm58, lp120, x32)
  const ts = [];
  for (let i = 0; i < base.length; i++) {
    const a = base[i], b = base[i + 1];
    if (b && /^[a-zñ]{1,4}$/.test(a) && /^[0-9]/.test(b)) { ts.push(a + b); i++; }
    else ts.push(a);
  }
  return ts.map(t => { const r = raiz(t); return { t, r, sin: SIN.get(r) || SIN.get(t) || [] }; });
};

// buscar(indice, texto, { limite, filtro, impulso, difuso }) → [{ item, score, parcial }] ordenado por relevancia.
// impulso(item) suma o resta puntos (p. ej. preferir lo que hay en stock).
export function buscar(indice, texto, { limite = 50, filtro, impulso, difuso = true } = {}) {
  const qs = prepararConsulta(texto);
  const { docs } = indice;
  if (!qs.length) return docs.filter(d => !filtro || filtro(d.item)).slice(0, limite).map(d => ({ item: d.item, score: 0, parcial: false }));
  const completa = compacto(texto);
  const calc = (usarDifuso, minimo) => {
    const out = [];
    for (const d of docs) {
      if (filtro && !filtro(d.item)) continue;
      let total = 0, ok = 0, enUnCampo = 0;
      const porCampo = d.f.map(() => 0);
      for (const q of qs) {
        let mejor = 0;
        d.f.forEach((f, k) => { const p = puntoPalabra(q, f, usarDifuso) * f.peso; if (p > 0) porCampo[k]++; if (p > mejor) mejor = p; });
        if (mejor > 0) { ok++; total += mejor; }
      }
      if (ok < minimo) continue;
      if (porCampo.some(c => c === qs.length)) enUnCampo = 1;
      let s = total / qs.length;
      if (ok === qs.length) s += 6 + enUnCampo * 4;
      // Texto exacto o por el inicio del nombre/campo principal
      d.f.forEach(f => { if (f.n === norm(texto).trim()) s += 25; else if (f.n.startsWith(norm(texto).trim())) s += 10; else if (completa.length >= 3 && f.cp.includes(completa)) s += 6; });
      if (impulso) s += impulso(d.item) || 0;
      out.push({ item: d.item, score: s, parcial: ok < qs.length });
    }
    return out;
  };
  // 1) todas las palabras, sin tolerancia; 2) con tolerancia a errores; 3) la mitad o más de las palabras
  let r = calc(false, qs.length);
  if (!r.length && difuso) r = calc(true, qs.length);
  if (!r.length && qs.length > 1) r = calc(difuso, Math.max(1, Math.ceil(qs.length * 0.5)));
  r.sort((a, b) => b.score - a.score);
  return r.slice(0, limite);
}

// Caché por lista: el índice se arma una sola vez mientras la lista no cambie
const CACHE = new WeakMap();
export function buscarEn(lista, campos, texto, opciones) {
  if (!Array.isArray(lista)) return [];
  let porCampos = CACHE.get(lista);
  if (!porCampos) { porCampos = new Map(); CACHE.set(lista, porCampos); }
  let idx = porCampos.get(campos);
  if (!idx) { idx = crearIndice(lista, campos); porCampos.set(campos, idx); }
  return buscar(idx, texto, opciones);
}
// Solo los elementos, en orden de relevancia (o la lista completa si no se escribió nada)
export const filtrarPorTexto = (lista, campos, texto, opciones) => {
  if (!palabras(texto).length) return lista;
  return buscarEn(lista, campos, texto, { limite: 100000, ...opciones }).map(r => r.item);
};

// ── Resaltado: devuelve trozos {t, hit} para pintar con <mark> ──
export function trozos(texto, consulta) {
  const original = String(texto == null ? "" : texto);
  const qs = prepararConsulta(consulta);
  if (!qs.length || !original) return [{ t: original, hit: false }];
  const out = []; let ult = 0;
  const re = /[A-Za-zÀ-ÖØ-öø-ÿ0-9ñÑ]+/g;
  let m;
  while ((m = re.exec(original))) {
    const w = norm(m[0]), r = raiz(w);
    let hit = false;
    for (const q of qs) {
      if (w === q.t || r === q.r || (q.t.length >= 2 && (w.startsWith(q.t) || r.startsWith(q.r))) || (q.t.length >= 3 && w.includes(q.t)) || q.sin.some(s => w === s || r === s)) { hit = true; break; }
      const lim = limiteTipos(q.t.length);
      if (lim && dist(q.t, w, lim) <= lim) { hit = true; break; }
    }
    if (hit) { if (m.index > ult) out.push({ t: original.slice(ult, m.index), hit: false }); out.push({ t: m[0], hit: true }); ult = m.index + m[0].length; }
  }
  if (ult < original.length) out.push({ t: original.slice(ult), hit: false });
  return out;
}

// ── Campos listos para cada tipo de dato ──
// Cliente del sistema (nombre, documento, contacto)
export const CAMPOS_CLIENTE = [
  { id: "nombre", peso: 3, get: c => [c.nombre, ...(c.aliases || [])] },
  { id: "doc", peso: 3, get: c => [c.docNumero, c.docTipo, c.nit] },
  { id: "contacto", peso: 2, get: c => [c.telefono, c.celular, c.email, c.contacto] },
  { id: "otros", peso: 0.8, get: c => [c.direccion, c.ciudad] },
];
// Orden de producción: número, cliente y productos. `etiquetas(o)` devuelve los textos de producto ya armados.
export const camposOrden = etiquetas => [
  { id: "num", peso: 3.2, get: o => o.orden },
  { id: "cliente", peso: 3, get: o => o.cliente },
  { id: "prod", peso: 2.2, get: o => etiquetas(o) },
  { id: "otros", peso: 0.8, get: o => [o.vendedor, o.sede, o.notas] },
];
// Cotización / remisión
export const CAMPOS_DOC = [
  { id: "num", peso: 3.2, get: d => [d.numero, d.id] },
  { id: "cliente", peso: 3, get: d => [d.cliente?.nombre, d.cliente?.docNumero, d.cliente?.telefono] },
  { id: "items", peso: 1.6, get: d => (d.items || []).map(i => i.nombre || i.desc || i.descripcion) },
  { id: "otros", peso: 0.8, get: d => [d.vendedor, d.sede, d.formaPago] },
];
// Producto de inventario: `etiqueta(p)` = texto visible del producto
export const camposInventario = etiqueta => [
  { id: "nombre", peso: 3, get: p => [etiqueta(p), p.nombre] },
  { id: "cat", peso: 1.6, get: p => [p.categoria, p.cat, p.sede] },
];

// Para listas con su propio orden/filtros: devuelve el Set de elementos que coinciden (null si no se escribió nada)
export const coincidencias = (lista, campos, texto) => {
  if (!palabras(texto).length) return null;
  return new Set(buscarEn(lista, campos, texto, { limite: 100000 }).map(r => r.item));
};
