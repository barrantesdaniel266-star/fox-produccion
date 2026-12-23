// Publica en la web todo el inventario y crea la malla en PVC por color (una referencia por medida y color, sin existencias).
// Uso: node scripts/publicar-web-y-colores.mjs "C:/ruta/cuenta.json" respaldo.json [--execute]
// Sin --execute solo muestra lo que haría. Las referencias nuevas llevan id "pvc_color_…".
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import fs from "fs";
import { COLORES_PVC, slugColor, colorDe } from "../src/colores.js";

const [ruta, respaldo] = process.argv.slice(2);
const EXECUTE = process.argv.includes("--execute");
initializeApp({ credential: cert(JSON.parse(fs.readFileSync(ruta, "utf8"))) });
const db = getFirestore();
const docs = (await db.collection("inventario").get()).docs.map(d => ({ id: d.id, ...d.data() }));
fs.writeFileSync(respaldo, JSON.stringify(docs, null, 1));

const ids = new Set(docs.map(d => d.id));
const bases = docs.filter(d => d.categoria === "Malla PVC" && !colorDe(d));
const nuevos = bases.flatMap(({ id, mov, ...b }) => COLORES_PVC.map(([color]) => ({
  id: `pvc_color_${id}_${slugColor(color)}`,
  data: { ...b, nombre: `${b.nombre} ${color.toUpperCase()}`, color, stock: {}, stockSinAsignar: 0, publicarWeb: true, importadoExcel: true },
}))).filter(n => !ids.has(n.id));
// Las bases sin color no se muestran en la web: la web enseña las de color.
const baseIds = new Set(bases.map(b => b.id));
const publicar = docs.filter(d => !d.publicarWeb && !baseIds.has(d.id));

console.log({ inventario: docs.length, aPublicar: publicar.length, pvcBase: bases.length, pvcNuevos: nuevos.length });
console.log("ejemplo", nuevos[0]?.data);
if (EXECUTE) {
  const ops = [...publicar.map(d => b => b.update(db.collection("inventario").doc(d.id), { publicarWeb: true })),
    ...nuevos.map(n => b => b.create(db.collection("inventario").doc(n.id), n.data))];
  for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach(f => f(b)); await b.commit(); }
  console.log("aplicado", ops.length);
}
