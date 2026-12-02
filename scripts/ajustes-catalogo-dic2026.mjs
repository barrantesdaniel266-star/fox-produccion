// Ajustes del catálogo (lista de gerencia, diciembre 2026): quitar, renombrar y agregar productos del INVENTARIO.
// Usa firebase-admin (las reglas de Firestore ya no permiten escribir sin sesión).
//
// Uso:
//   node scripts/ajustes-catalogo-dic2026.mjs "C:/ruta/cuenta-de-servicio.json"            -> DRY-RUN (no escribe nada)
//   node scripts/ajustes-catalogo-dic2026.mjs "C:/ruta/cuenta-de-servicio.json" --execute  -> aplica los cambios
//
// Seguridad:
//  - Un producto SOLO se elimina si su stock es 0 en todas las sedes; si tiene stock se lista y NO se toca.
//  - Los renombres no tocan stock, precios ni movimientos.
//  - Los productos nuevos se crean con stock 0 y, cuando no hay precio conocido, sin precio mínimo
//    (el Inventario los marcará «sin precio mínimo» para que gerencia lo asigne).
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import fs from "fs";

const ruta = process.argv[2];
const EXECUTE = process.argv.includes("--execute");
if (!ruta || ruta.startsWith("--")) { console.error("Falta la ruta del JSON de la cuenta de servicio."); process.exit(1); }
initializeApp({ credential: cert(JSON.parse(fs.readFileSync(ruta, "utf8"))) });
const db = getFirestore();

// Clave para comparar nombres sin importar espacios, mayúsculas ni coma/punto decimal
const key = s => String(s || "").toUpperCase().replace(/\s+/g, "").replace(/,/g, ".");
const total = p => ["Centro", "Santa Lucia", "La Granja"].reduce((a, s) => a + (Number(p.stock?.[s]) || 0), 0) + (Number(p.stockSinAsignar) || 0);

const snap = await db.collection("inventario").get();
const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));

// ── 1. QUITAR ──────────────────────────────────────────────────
const REGLAS_QUITAR = [
  ["Concertina galvanizada", p => /^CONCERTINA GALVANIZADA/.test(String(p.nombre).toUpperCase())],
  ["Malla 12,5 OSCURO", p => /^MALLA\b.*12[.,]5.*OSCURO/.test(String(p.nombre).toUpperCase())],
  ['Malla Cal 14 H 2"1/2 * 1.30', p => /^MALLA ESLABONADA CAL 14 H 2"1\/2 ?\* ?1[.,]30$/.test(String(p.nombre).toUpperCase().replace(/\s+/g, " "))],
  ['Malla Cal 10,5 H 2"1/2 de 1.95 / 1.98 / 2.45', p => /^MALLA ESLABONADA CAL 10[.,]5 H 2"1\/2 ?\* ?(1[.,]95|1[.,]98|2[.,]45)$/.test(String(p.nombre).toUpperCase().replace(/\s+/g, " "))],
];
const quitar = [], quitarBloqueado = [];
for (const [motivo, test] of REGLAS_QUITAR) for (const p of docs.filter(test)) (total(p) > 0 ? quitarBloqueado : quitar).push({ id: p.id, nombre: p.nombre, motivo, stock: total(p) });
const idsQuitar = new Set(quitar.map(x => x.id));

// ── 2. RENOMBRAR ───────────────────────────────────────────────
const REGLAS_RENOMBRAR = [
  [/^MALLA PVC\b/i, (n) => n.replace(/^MALLA PVC\b/i, "MALLA ESLABONADA RECUBIERTA EN PVC")],
  [/^GRAPA$/i, () => 'GRAPA 1" X 1/4"'],
  [/^POSTE TERMINADO CAL (\d+) EN (.+)$/i, (n, m) => `POSTE GALVANIZADO TERMINADO CAL ${m[1]} EN ${m[2]} * 3 MTS`],   // los existentes son postes de 3 m
  [/^GAVION MANUAL CAL (.+?) H (.+)$/i, (n, m) => `GAVION TRIPLE TORSION MANUAL 2*1*1 CAL ${m[1]} H ${m[2]}`],
  [/^GAVION(?:ES)? MAQUINADO (?:CON )?CAL (.+?) H (.+)$/i, (n, m) => `GAVION TRIPLE TORSION MAQUINADO CAL ${m[1]} H ${m[2]}`],
  [/^ALAMBRE CAL (\d+(?:[.,]\d+)?)( \(.*\))?$/i, (n, m) => `ALAMBRE GALVANIZADO CAL ${m[1]}${m[2] || ""}`],        // solo alambre liso: no toca PVC / OSCURO / ORIGINAL
];
const renombrar = [], renombrarDuplicado = [];
const usados = new Set(docs.filter(p => !idsQuitar.has(p.id)).map(p => key(p.nombre)));
for (const p of docs) {
  if (idsQuitar.has(p.id)) continue;
  const n = String(p.nombre || "").trim().replace(/\s+/g, " ");
  for (const [re, fn] of REGLAS_RENOMBRAR) {
    const m = re.exec(n);
    if (!m) continue;
    const nuevo = fn(n, m);
    if (key(nuevo) === key(n)) break;
    if (usados.has(key(nuevo))) { renombrarDuplicado.push({ id: p.id, de: n, a: nuevo }); break; }
    usados.delete(key(n)); usados.add(key(nuevo));
    renombrar.push({ id: p.id, de: n, a: nuevo });
    break;
  }
}

// ── 3. AGREGAR (solo si no existe, ya con los renombres aplicados) ──
const ESL = { "12,5": { '2"1/4': 12000 }, "14": { '2"': 10000 } };        // $/m² (mismas tablas de CATÁLOGO 2026)
const nuevos = [];
const N = (nombre, categoria, unidad, precioMin = "") => { if (!usados.has(key(nombre)) && !nuevos.some(x => key(x.nombre) === key(nombre))) nuevos.push({ nombre, categoria, unidad, precioMin }); };
// Malla eslabonada
for (const h of ["1.20", "1.50", "2"]) N(`MALLA ESLABONADA CAL 12,5 H 2"1/4 * ${h}`, "Malla Eslabonada", "m²", ESL["12,5"]['2"1/4']);
for (const h of ["1", "1.20", "1.50", "2"]) { N(`MALLA ESLABONADA CAL 14 H 2" * ${h}`, "Malla Eslabonada", "m²", ESL["14"]['2"']); N(`MALLA ESLABONADA CAL 14 H 2"1/2 * ${h}`, "Malla Eslabonada", "m²", 8000); }
// Malla ondulada ($/m² conocidos del catálogo 2026; los demás sin precio)
const OND = { "8": { '3/4"': 126000, '1/4"': 89600, '1"': "", '1"1/2': "", '2"': 50000 }, "10,5": { '1/2"': 80000, '1"': 42000, '1"1/2': 38000, '2"': 29000 }, "12,5": { '1/2"': 62600, '1"': 40000, '1"1/2': 30000, '2"': 27000 } };
for (const [cal, hs] of Object.entries(OND)) for (const [h, v] of Object.entries(hs)) N(`MALLA ONDULADA CAL ${cal} H ${h}`, "Malla Ondulada", "m²", v);
// Postes galvanizados terminados: calibres 18/16/14 · 1"1/2 y 2" · largos 3, 2.5 y 2 m
const PRECIO_POSTE3 = { "18|1\"1/2": 45000, "18|2\"": 55000, "16|1\"1/2": 55000, "16|2\"": 65000 };
for (const cal of ["18", "16", "14"]) for (const pul of ['1"1/2', '2"']) for (const l of ["3", "2.5", "2"]) N(`POSTE GALVANIZADO TERMINADO CAL ${cal} EN ${pul} * ${l} MTS`, "Postes", "unidades", l === "3" ? (PRECIO_POSTE3[`${cal}|${pul}`] ?? "") : "");
// Alambre de púas: calibre y rollo
for (const [cal, rollos] of Object.entries({ "12,5": [400, 300], "14,5": [500, 200, 100], "16,5": [400, 200] })) for (const r of rollos) N(`ALAMBRE DE PUAS CAL ${cal} * ${r} MTS`, "Alambre de Púas", "unidades");
// Gaviones
const GM = "GAVION TRIPLE TORSION MANUAL";
N(`${GM} 2*1*1 CAL 10.5 H 10*10`, "Gaviones", "unidades", 160000);
N(`${GM} 2*1*1 CAL 12.5 H 10*10`, "Gaviones", "unidades", 85000);
N(`${GM} 2*1*1 CAL 12.5 H 12*12`, "Gaviones", "unidades", 75000);
N(`${GM} 2*1*1 CAL 12.5 NETO H 12*12`, "Gaviones", "unidades");
N(`${GM} 2*1*1 CAL 10.5 EXTERNO RECUBIERTO PVC H 10*10`, "Gaviones", "unidades");
N(`${GM} 1*1*1 CAL 12.5 H 10*10`, "Gaviones", "unidades");
N(`${GM} 1*1*1 CAL 12.5 H 12*12`, "Gaviones", "unidades");
N(`${GM} 2*1*0.50 CAL 12.5 H 10*10`, "Gaviones", "unidades");
N(`${GM} 2*1*0.50 CAL 12.5 H 12*12`, "Gaviones", "unidades");
N("GAVION TRIPLE TORSION MAQUINADO CAL 12.5 (2.4MM) H 12*12", "Gaviones", "unidades");
N("GAVION TRIPLE TORSION MAQUINADO CAL 12.5 (2.6MM) H 12*12", "Gaviones", "unidades");
N("GAVION TRIPLE TORSION MAQUINADO CAL 12.5 (2.6MM) H 10*10", "Gaviones", "unidades");

// ── Resumen ────────────────────────────────────────────────────
console.log(`\n=== ${EXECUTE ? "EJECUCIÓN REAL" : "DRY-RUN (no se escribe nada)"} · inventario actual: ${docs.length} productos ===`);
console.log(`\nA ELIMINAR (${quitar.length}) — stock 0:`); quitar.forEach(x => console.log(`  - ${x.nombre}   [${x.motivo}]`));
if (quitarBloqueado.length) { console.log(`\nNO SE ELIMINAN (${quitarBloqueado.length}) — tienen stock; ajústalos a 0 (salida) y vuelve a correr:`); quitarBloqueado.forEach(x => console.log(`  ! ${x.nombre}  (stock ${x.stock})  [${x.motivo}]`)); }
console.log(`\nA RENOMBRAR (${renombrar.length}):`); renombrar.forEach(x => console.log(`  ${x.de}\n     -> ${x.a}`));
if (renombrarDuplicado.length) { console.log(`\nNO SE RENOMBRAN (el nombre nuevo ya existe; revisar duplicados a mano) (${renombrarDuplicado.length}):`); renombrarDuplicado.forEach(x => console.log(`  ? ${x.de}  ->  ${x.a}`)); }
console.log(`\nA CREAR (${nuevos.length}) — stock 0:`); nuevos.forEach(x => console.log(`  + ${x.nombre}  [${x.categoria}, ${x.unidad}]  ${x.precioMin === "" ? "(sin precio: asignar en Inventario)" : "$" + x.precioMin}`));

if (!EXECUTE) { console.log("\nDry-run: no se escribió nada. Revisa la lista y usa --execute para aplicar."); process.exit(0); }

const ts = Date.now();
const b = db.batch(); let ops = 0;
const flush = async () => { if (ops) { await b.commit(); } };
for (const x of quitar) { b.delete(db.collection("inventario").doc(x.id)); ops++; }
for (const x of renombrar) { b.update(db.collection("inventario").doc(x.id), { nombre: x.a, importadoExcel: true }); ops++; }
nuevos.forEach((n, i) => {
  const id = `inv_ajuste1202_${ts}_${i}`;
  b.set(db.collection("inventario").doc(id), {
    id, nombre: n.nombre, categoria: n.categoria, calibre: "", medida: "", color: "", unidad: n.unidad,
    origen: "importado", importadoExcel: true, minimo: 0, precioMin: n.precioMin,
    stock: { "Centro": 0, "Santa Lucia": 0, "La Granja": 0 },
    mov: [{ ts, tipo: "alta", sede: "—", cant: 0, motivo: "Alta por ajuste de catálogo (dic 2026)", usuario: "Ajuste catálogo" }],
    creadoPor: "Ajuste catálogo", timestamp: ts,
  });
  ops++;
});
if (ops > 450) { console.error("Demasiadas operaciones para un solo lote; avísale a Claude para dividirlo."); process.exit(1); }
await flush();
console.log(`\nListo: ${quitar.length} eliminados, ${renombrar.length} renombrados, ${nuevos.length} creados.`);
process.exit(0);
