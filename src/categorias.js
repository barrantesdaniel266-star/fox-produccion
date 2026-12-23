// Categorías del inventario, en un solo lugar: el sistema y la web las muestran con el mismo nombre, orden y foto.
// `k` es el valor guardado en Firestore (no cambiarlo). `calc` elige la calculadora de la web.
const F = n => `/web/img/cat/${n}.jpg`;
export const CATEGORIAS = [
  { k: "Malla Eslabonada", id: "eslabonada", n: "Malla eslabonada", foto: F("p-eslabonada"), fotos: [F("p-eslabonada"), F("p-esl-hueco-grande")], calc: "cerca", datos: [["Hueco", 'De 1" a 3"'], ["Calibre", "Del 8 al 16"]] },
  { k: "Malla PVC", id: "pvc", n: "Malla eslabonada en PVC", foto: F("p-pvc"), calc: "pvc", datos: [["Fabricación", "A pedido"], ["Color", "A elección"]] },
  { k: "Malla Ondulada", id: "ondulada", n: "Malla ondulada", unidad: "m²", datos: [["Calibre", "8, 10.5 y 12.5"], ["Se vende por", "m²"]] },
  { k: "Malla", id: "gallinero", n: "Malla gallinero, pajarito y césped", foto: F("p-gallinero"), fotos: [F("p-gallinero"), F("p-gallinero-hueco-grande")], unidad: "rollos", datos: [["Rollo", "30 y 36 m"], ["Hueco", '1/2", 3/4", 1 1/4" y 2"']] },
  { k: "Postes", id: "postes", n: "Postes galvanizados", foto: F("p-poste-tubos"), unidad: "unidades", datos: [["Diámetro", '1 1/2" y 2"'], ["Calibre", "14, 16 y 18"]] },
  { k: "Tubos", id: "tubos", n: "Tubos galvanizados", foto: F("p-tubos"), unidad: "unidades", datos: [["Diámetro", '1 1/2" y 2"'], ["Largo", "3 y 6 m"], ["Calibre", "14, 16 y 18"]] },
  { k: "Alambre", id: "alambre", n: "Alambre", unidad: "kg", datos: [["Galvanizado", "Calibre 11, 12.5 y 14"], ["PVC", "Calibre 8 y 11, varios colores"]] },
  { k: "Alambre de Púas", id: "puas", n: "Alambre de púas", foto: F("p-puas"), unidad: "rollos", datos: [["Calibre", "12.5, 14.5 y 16.5"], ["Rollo", "De 100 a 500 m"]] },
  { k: "Concertina", id: "concertina", n: "Concertina", unidad: "unidades", datos: [["Material", "Acero inoxidable o galvanizada"], ["Largo", "6 m"]] },
  { k: "Cable", id: "cables", n: "Cables", foto: F("c-cables"), calc: "cable", datos: [["Se cotiza por", "Foto y cantidad"]] },
  { k: "Gaviones", id: "gaviones", n: "Gaviones", unidad: "unidades", datos: [["Tipo", "Manual y maquinado"], ["Calibre", "11, 12.5 y 13"]] },
  { k: "Accesorios", id: "accesorios", n: "Accesorios", unidad: "unidades", datos: [["Incluye", "Varilla, perro, tensor, tapón, grapa, platina y ángulo"]] },
  { k: "Otro", id: "otros", n: "Otros", unidad: "unidades", datos: [] },
];
export const categoria = k => CATEGORIAS.find(c => c.k === k);
export const catNombre = k => categoria(k)?.n || k;
