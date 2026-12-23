// Utilidades del sitio público
export const money = n => "$" + Number(n).toLocaleString("es-CO");

// "321 424 0407 · 322 914 7720" -> ["573214240407","573229147720"]
export const telefonosWa = txt =>
  (String(txt || "").match(/(?:\+?57)?\s*3\d{2}[\s.-]?\d{3}[\s.-]?\d{4}/g) || [])
    .map(t => "57" + t.replace(/\D/g, "").replace(/^57/, ""));

export const waLink = (num, texto) =>
  `https://wa.me/${String(num || "").replace(/\D/g, "")}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;

export const mapaEmbed = (dir, ciudad = "Bogotá, Colombia") =>
  `https://www.google.com/maps?q=${encodeURIComponent(`${dir}, ${ciudad}`)}&output=embed`;
export const mapaRuta = (dir, ciudad = "Bogotá, Colombia") =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${dir}, ${ciudad}`)}`;

// Nombre visible de una categoría del inventario (la clave guardada no cambia; igual que en el sistema)
export const catNombre = c => ({ "Malla PVC": "Malla eslabonada recubierta en PVC" }[c] || c);

export const DISP = {
  disponible:  { t: "Disponible",     cls: "ok" },
  pocas:       { t: "Pocas unidades", cls: "low" },
  bajo_pedido: { t: "Bajo pedido",    cls: "ord" },
  consultar:   { t: "Consultar existencia", cls: "ord" },
};
