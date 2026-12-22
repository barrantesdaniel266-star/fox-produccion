// Genera src/web/catalogoBase.js (todas las referencias visibles en la web) desde data/productos.xlsx.
// Solo nombres, categoría y unidad: nunca cantidades ni costos.  Uso: node scripts/generar-catalogo-web.mjs
import XLSXPkg from "xlsx"; import fs from "fs";
const XLSX = XLSXPkg.default || XLSXPkg;
const rows = XLSX.utils.sheet_to_json(XLSX.readFile("data/productos.xlsx").Sheets["INVENTARIO"] || Object.values(XLSX.readFile("data/productos.xlsx").Sheets)[0], { header: 1, defval: null });
const limpio = s => String(s || "").trim().replace(/\s+/g, " ");
const categoria = n => /^ALAMBRE DE PUAS/.test(n) ? "Alambre de Púas" : /^ALAMBRE/.test(n) ? "Alambre"
  : /^MALLA (ESLABONADA|IMPORTADA|MAQUINADA)/.test(n) ? "Malla Eslabonada" : /^MALLA/.test(n) ? "Malla" : /^GAVION/.test(n) ? "Gaviones"
  : /^CONCERTINA/.test(n) ? "Concertina" : /^POSTE/.test(n) ? "Postes" : /^TUBO/.test(n) ? "Tubos"
  : /^(GUAYA|VARILLA|PERRO|TENSOR|TAPON|GRAPA|PLATINA|ANGULO)/.test(n) ? "Accesorios" : "Otro";
const out = new Map();
for (const r of rows) {
  const nombre = limpio(r[1]);
  if (typeof r[0] !== "number" || !nombre || out.has(nombre)) continue;
  const u = limpio(r[2]).toUpperCase();
  out.set(nombre, { nombre, categoria: categoria(nombre), unidad: u === "KILOS" ? "kg" : u === "MTS" ? "metros" : "unidades" });
}
fs.writeFileSync("src/web/catalogoBase.js", `// Generado por scripts/generar-catalogo-web.mjs. No editar a mano.\nexport const BASE = ${JSON.stringify([...out.values()], null, 1)};\n`);
console.log(out.size, "referencias");
