// Colores que maneja Fox, en un solo lugar: órdenes, cotizaciones, inventario y web leen de aquí.
// La lista sale de los alambres PVC del inventario, más blanco y gris que ya estaban en el sistema.
export const COLORES_PVC = [
  ["Verde militar", "#4b5d2a"], ["Verde claro", "#4caf50"], ["Verde oscuro", "#14523a"], ["Azul", "#1e88d8"],
  ["Agua marina", "#22c1b5"], ["Amarillo", "#f2c200"], ["Naranja", "#f07818"], ["Rojo", "#d32f2f"],
  ["Negro", "#2b2b2d"], ["Blanco", "#f2f2ef"], ["Gris", "#8d939a"],
];
export const slugColor = n => n.toLowerCase().replace(/ /g, "-");

// Color de un producto: el campo `color`, o el que venga escrito en el nombre.
export function colorDe(p) {
  const t = String(p?.color || "").trim() ||
    (String(p?.nombre || "").toUpperCase().match(/\b(AGUA MARINA|AMARILLO|AZUL|NARANJA|NEGRO|ROJO|BLANCO|GRIS|VERDE(?: IMPORTADO)?(?: CLARO| MILITAR| OSCURO)?)\b/) || [])[1] || "";
  const s = t.replace(/ importado/i, "").toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : "";
}
