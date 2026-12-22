// Catálogo de la web: todas las referencias del inventario, con los datos en vivo encima cuando están publicadas.
import { BASE } from "./catalogoBase.js";
import { FAMILIAS, MM } from "./familias.js";

const clave = n => String(n || "").replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim().toUpperCase();
const num = s => String(s).replace(",", ".");

// Medidas que ya vienen escritas en el nombre.
export function ficha(p) {
  const n = clave(p.nombre);
  const cal = p.calibre || (n.match(/CAL ?(\d+(?:[.,]\d+)?)/) || [])[1];
  const hueco = (n.match(/ H (\d+"\d+\/\d+|\d+\/\d+"|\d+"|\d+\*\d+)/) || [])[1];
  const alto = /^MALLA/.test(n) ? (n.match(/\* ?(\d+(?:[.,]\d+)?)(?: OSCURO)?$/) || [])[1] : null;
  const largo = (n.match(/\* ?(\d+) ?(?:MTS|M)\b/) || [])[1];
  const diam = (n.match(/ EN (\d+"(?:\d+\/\d+)?)/) || [])[1];
  const color = p.color || (n.match(/PVC (.+)$/) || [])[1];
  const huecoTxt = hueco && (hueco.includes("*") ? hueco.replace("*", " × ") + " cm" : hueco.replace(/(\d+)"(\d+\/\d+)/, '$1 $2"'));
  return [["Calibre", cal && num(cal)], ["Grosor del alambre", cal && MM[num(cal)] && `${String(MM[num(cal)]).replace(".", ",")} mm (BWG)`],
    ["Hueco", huecoTxt], ["Altura", alto && `${num(alto).replace(".", ",")} m`], ["Diámetro", diam], ["Largo", largo && `${largo} m`], ["Color", color && color.toLowerCase()]].filter(r => r[1]);
}

export const tipoDe = p => FAMILIAS.flatMap(f => f.tipos).find(t => t.cats.includes(p.categoria) && (!t.re || t.re.test(p.nombre)) && (!t.no || !t.no.test(p.nombre)));
export const fotoDe = p => p.imagen || tipoDe(p)?.foto || "";

export function unir(vivos) {
  const porNombre = new Map(vivos.map(p => [clave(p.nombre), p]));
  const base = BASE.map((b, i) => {
    const v = porNombre.get(clave(b.nombre));
    if (v) porNombre.delete(clave(b.nombre));
    return v || { id: "ref-" + i, ...b, calibre: "", medida: "", color: "", imagen: "", precio: null, disponibilidad: "consultar" };
  });
  return [...porNombre.values(), ...base];
}

// Búsqueda por palabras: tolera tildes, coma o punto decimal y "cal 12,5".
const plano = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/,/g, ".").replace(/(\d+\.\d*?)0+\b/g, "$1").replace(/(\d)\.(?!\d)/g, "$1")
  .replace(/\b(calibre|calib)\b/g, "cal").match(/[a-z]+|\d+\/\d+|\d+(?:\.\d+)?/g) || [];
const indice = new WeakMap();
const palabras = p => {
  if (!indice.has(p)) indice.set(p, plano([p.nombre, p.categoria, tipoDe(p)?.n, p.color, p.medida, p.calibre && "cal " + p.calibre].join(" ")));
  return indice.get(p);
};
export function filtrar(lista, q) {
  const t = plano(q);
  if (!t.length) return [];
  const hay = (w, x, antes) => /^\d/.test(x) ? w === x : w.startsWith(x.length > 4 ? x.replace(/(es|s)$/, "") : x);
  return lista.filter(p => {
    const w = palabras(p);
    return t.every((x, i) => t[i - 1] === "cal" && /^\d/.test(x) ? w.some((y, j) => y === x && w[j - 1] === "cal") : w.some(y => hay(y, x)));
  });
}
