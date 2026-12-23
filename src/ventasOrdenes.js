// Cada orden de producción de un cliente es una venta (decisión de gerencia, 22 dic 2026).
// Aquí se convierten en ventas para el Tablero; no se escribe nada en la base.
const n = v => Number(v) || 0;

// El precio de la orden se ha escrito de dos formas: por m²/unidad o como total del ítem.
// Ningún producto vale más de $60.000 el m² ni $100.000 la unidad: de ahí para arriba es el total.
// Menos de $1.000 es un error de digitación y se cuenta como «sin precio».
export function valorItem(it) {
  const p = n(it.precioVenta), m2 = n(it.metros) || n(it.ancho) * n(it.alto), q = m2 || n(it.cantidad);
  if (p < 1000) return { q, v: 0 };
  return { q, v: p < (m2 ? 60000 : 100000) ? p * q : p };
}

const interna = c => /stock|inventario/i.test(c || "");   // producción para bodega, no es venta
const plano = s => String(s || "").trim().toLowerCase();

export function ventasDeOrdenes(orders, remisiones, normalizeItems, nombreProducto) {
  // Una orden que ya salió en una remisión se cuenta una sola vez (la remisión manda).
  const rem = remisiones.filter(d => d.tipo === "remision");
  const porRef = new Set(rem.map(d => String(d.ordenRef || "")).filter(Boolean));
  const porNumero = new Set(rem.map(d => `${d.numero}|${plano(d.cliente?.nombre)}`));
  return (orders || []).filter(o => !interna(o.cliente) && !o.pasadaAInventario && !/^(test|prueba)$/i.test(String(o.orden).trim()) && !/^(test|prueba)$/i.test(String(o.cliente || "").trim())
    && !porRef.has(String(o.orden)) && !porNumero.has(`${String(o.remision || "").trim()}|${plano(o.cliente)}`)).map(o => {
    const items = normalizeItems(o).map(it => {
      const { q, v } = valorItem(it);
      return { descripcion: [nombreProducto(it.producto), it.calibre && "Cal " + it.calibre].filter(Boolean).join(" "), producto: it.producto, cantidad: q, valorTotal: v };
    });
    const total = items.reduce((a, i) => a + i.valorTotal, 0);
    return { tipo: "remision", deOrden: true, timestamp: o.timestamp, sede: o.sede, total, saldo: 0, creadoPor: o.vendedora, atendioNombre: o.vendedoraName || o.vendedora, cliente: { nombre: o.cliente }, items, sinPrecio: items.some(i => !i.valorTotal) };
  });
}
