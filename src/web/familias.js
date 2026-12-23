// Cómo se ORDENAN los productos en la web. `cats` son las categorías del Inventario (no cambian): si hay
// existencias publicadas de esas categorías se muestran; si no, el visitante usa la calculadora (`calc`).
export const HUECOS = ['1"', '1 1/4"', '1 1/2"', '2"', '2 1/4"', '2 1/2"', '3"'];
export const CALIBRES = ["8", "9", "10", "10.5", "11", "12", "12.5", "13", "14", "16"];
// Diámetro del alambre en mm según la norma BWG (referencia; el fabricante puede tener tolerancias).
export const MM = { "8": 4.19, "9": 3.76, "10": 3.4, "10.5": 3.23, "11": 3.05, "12": 2.77, "12.5": 2.59, "13": 2.41, "14": 2.11, "16": 1.65 };
export const COLORES_PVC = [["Verde", "#2f7d4f"], ["Azul", "#1e9be0"], ["Negro", "#3a3a3c"], ["Blanco", "#f4f4f2"], ["Gris", "#8d939a"]];
export const ALTURAS = ["1", "1.2", "1.5", "1.8", "2", "2.5"];
// Fotos reales de cables. El inventario no tiene nombres para ellos, así que se piden por foto.
export const FOTOS_CABLE = ["unipolar", "azul", "amarillo", "rojo", "negro", "duplex", "encauchetado", "polarizado", "parlante", "telefonico", "cobre"];

// Los nombres salen del inventario (data/productos.xlsx). `re` / `no` separan productos que comparten categoría.
const F = n => `/web/img/cat/${n}.jpg`;
export const FAMILIAS = [
  {
    k: "mallas", n: "Mallas", foto: F("p-mallas"), intro: "Tejidas en nuestra planta. Elige hueco, calibre y acabado.",
    tipos: [
      { id: "eslabonada", n: "Malla eslabonada", foto: F("p-eslabonada"), fotos: [F("p-eslabonada"), F("p-esl-hueco-grande"), F("p-esl-bodega")], cats: ["Malla Eslabonada"], calc: "cerca", datos: [["Hueco", 'De 1" a 3"'], ["Calibre", "Del 8 al 16"]] },
      { id: "pvc", n: "Malla eslabonada en PVC", foto: F("p-pvc"), fotos: [F("p-pvc"), F("p-mallas")], cats: ["Malla PVC"], calc: "pvc", datos: [["Fabricación", "A pedido"], ["Color", "A elección"]] },
      { id: "gallinero", n: "Malla gallinero y pajarito", foto: F("p-gallinero"), fotos: [F("p-gallinero"), F("p-gallinero-hueco-grande")], cats: ["Malla"], no: /c[eé]sped/i, unidad: "rollos", datos: [["Rollo", "30 y 36 m"], ["Hueco", '1/2", 3/4", 1 1/4" y 2"']] },
      { id: "cesped", n: "Malla césped", cats: ["Malla", "Otro"], re: /c[eé]sped/i, unidad: "metros", datos: [["Calibre", "16"], ["Hueco", '1 1/2"']] },
      { id: "ondulada", n: "Malla ondulada", cats: ["Malla Ondulada"], unidad: "m²", datos: [["Calibre", "8, 10.5 y 12.5"], ["Se vende por", "m²"]] },
    ],
  },
  {
    k: "postes", n: "Postes y tubería", foto: F("p-tubos"), intro: "La estructura que sostiene el cerramiento.",
    tipos: [
      { id: "postes", n: "Poste terminado", foto: F("p-poste-tubos"), cats: ["Postes"], unidad: "unidades", datos: [["Diámetro", '1 1/2" y 2"'], ["Calibre", "14, 16 y 18"]] },
      { id: "tubos", n: "Tubo galvanizado", foto: F("p-tubos"), fotos: [F("p-tubos"), F("p-tubos-arrume")], cats: ["Tubos"], unidad: "unidades", datos: [["Diámetro", '1 1/2" y 2"'], ["Largo", "3 y 6 m"], ["Calibre", "14, 16 y 18"]] },
    ],
  },
  {
    k: "alambres", n: "Alambres y seguridad", foto: F("p-puas"), intro: "Para amarrar, tensar y proteger la parte alta.",
    tipos: [
      { id: "puas", n: "Alambre de púas", foto: F("p-puas"), cats: ["Alambre de Púas"], unidad: "rollos", datos: [["Calibre", "12.5, 14.5 y 16.5"], ["Rollo", "De 100 a 500 m"]] },
      { id: "concertina", n: "Concertina", cats: ["Concertina"], unidad: "unidades", datos: [["Material", "Acero inoxidable o galvanizada"], ["Largo", "6 m"]] },
      { id: "alambre", n: "Alambre galvanizado", cats: ["Alambre"], no: /pvc|guaya/i, unidad: "kg", datos: [["Calibre", "11, 12.5 y 14"]] },
      { id: "alambrepvc", n: "Alambre PVC", cats: ["Alambre"], re: /pvc/i, unidad: "kg", datos: [["Calibre", "8 y 11"], ["Color", "Varios"]] },
      { id: "guaya", n: "Guaya", foto: F("p-guaya"), cats: ["Accesorios", "Alambre", "Cable"], re: /guaya/i, unidad: "metros", datos: [["Medida", '1/8"']] },
    ],
  },
  {
    k: "cables", n: "Cables", foto: F("c-cables"), intro: "Elige el cable por la foto y dinos cuánto necesitas.",
    tipos: [
      { id: "cables", n: "Cables", foto: F("unipolar"), cats: ["Cable"], no: /guaya/i, calc: "cable", datos: [["Se cotiza por", "Foto y cantidad"]] },
    ],
  },
  {
    k: "otros", n: "Gaviones y accesorios", intro: "Contención de terreno y piezas para instalar.",
    tipos: [
      { id: "gaviones", n: "Gavión", cats: ["Gaviones"], unidad: "unidades", datos: [["Tipo", "Manual y maquinado"], ["Calibre", "11, 12.5 y 13"]] },
      { id: "accesorios", n: "Accesorios", cats: ["Accesorios", "Otro"], no: /guaya|c[eé]sped/i, unidad: "unidades", datos: [["Incluye", "Varilla, perro, tensor, tapón, grapa, platina y ángulo"]] },
    ],
  },
];

const conocidas = FAMILIAS.flatMap(f => f.tipos.flatMap(t => t.cats));
// Una categoría nueva del inventario cae en la última familia, así ningún producto queda fuera.
export const familiaDe = cat => FAMILIAS.find(f => f.tipos.some(t => t.cats.includes(cat)))?.k || (conocidas.includes(cat) ? "" : "otros");
