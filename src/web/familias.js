// Cómo se ORDENAN los productos en la web. Las claves de `cats` son las categorías del Inventario (no cambian);
// aquí solo se agrupan para el visitante. La malla eslabonada es UN producto con dos acabados (galvanizada o PVC).
// Las medidas son las mismas opciones que usa el sistema (OPC_* en src/App.jsx).
export const HUECOS = ['1"', '1 1/4"', '1 1/2"', '2"', '2 1/4"', '2 1/2"', '3"'];
export const CALIBRES = ["8", "9", "10", "10.5", "11", "12", "12.5", "13", "14", "16"];
export const COLORES_PVC = [["Verde", "#2f7d4f"], ["Negro", "#3a3a3c"], ["Blanco", "#f4f4f2"], ["Gris", "#8d939a"]];
export const ALTURAS = ["1", "1.2", "1.5", "1.8", "2", "2.5"];

export const FAMILIAS = [
  {
    k: "mallas", n: "Mallas", intro: "Tejidas en nuestra planta. Elige hueco, calibre y acabado.",
    tipos: [
      { n: "Malla eslabonada galvanizada", foto: "/web/img/prod/eslabonada.jpg", cats: ["Malla Eslabonada"], armar: true, datos: [["Hueco", 'De 1" a 3"'], ["Calibre", "Del 8 al 16"]] },
      { n: "Malla en PVC", foto: "/web/img/prod/pvc.jpg", cats: ["Malla PVC"], pvc: true, datos: [["Fabricación", "A pedido"], ["Color", "Verde, negro, blanco o gris"]] },
      { n: "Malla ondulada", foto: "/web/img/prod/ondulada.jpg", cats: ["Malla Ondulada"], datos: [["Calibre", "8, 10.5 y 12.5"], ["Se vende por", "m²"]] },
      { n: "Gallinero y pajarito", foto: "/web/img/prod/gallinero.jpg", cats: ["Malla"], datos: [["Se vende por", "Rollo"]] },
    ],
  },
  {
    k: "postes", n: "Postes y tubería", intro: "La estructura que sostiene el cerramiento.",
    tipos: [
      { n: "Postes galvanizados", foto: "/web/img/prod/postes.jpg", cats: ["Postes"], datos: [["Diámetro", '1 1/2" y 2"'], ["Largo", "2, 2.5 y 3 m"], ["Calibre", "14, 16 y 18"]] },
      { n: "Tubos", foto: "/web/img/prod/tubos.jpg", cats: ["Tubos"], datos: [["Se vende por", "Unidad"]] },
    ],
  },
  {
    k: "alambres", n: "Alambres y seguridad", intro: "Para amarrar, tensar y proteger la parte alta.",
    tipos: [
      { n: "Alambre de púas", foto: "/web/img/prod/puas.jpg", cats: ["Alambre de Púas"], datos: [["Calibre", "12.5, 14.5 y 16.5"], ["Se vende por", "Rollo"]] },
      { n: "Concertina", foto: "/web/img/prod/concertina.jpg", cats: ["Concertina"], datos: [["Material", "Acero inoxidable"]] },
      { n: "Alambre galvanizado", foto: "/web/img/prod/alambre.jpg", cats: ["Alambre"], datos: [["Se vende por", "kg"]] },
    ],
  },
  {
    k: "cables", n: "Cables", intro: "Una línea aparte: cable de acero para tensar, sostener e izar.",
    tipos: [
      { n: "Cable de acero", foto: "/web/img/prod/cable.jpg", cats: ["Cable"], datos: [["Referencia y medida", "Según tu proyecto"]] },
    ],
  },
  {
    k: "otros", n: "Gaviones y accesorios", intro: "Contención de terreno y piezas para instalar.",
    tipos: [
      { n: "Gaviones de triple torsión", foto: "/web/img/prod/gaviones.jpg", cats: ["Gaviones"], datos: [["Tipo", "Manual, maquinado y con diafragma"], ["Medida", "2×1×1, 1×1×1 y 2×1×0.50 m"], ["Calibre", "10.5 y 12.5"]] },
      { n: "Accesorios", foto: "/web/img/prod/accesorios.jpg", cats: ["Accesorios"], datos: [["Se vende por", "Unidad"]] },
    ],
  },
];

const conocidas = FAMILIAS.flatMap(f => f.tipos.flatMap(t => t.cats));
// Una categoría nueva del inventario cae en la última familia, así ningún producto queda fuera.
export const familiaDe = cat => FAMILIAS.find(f => f.tipos.some(t => t.cats.includes(cat)))?.k || (conocidas.includes(cat) ? "" : "otros");
