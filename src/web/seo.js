// Fuente única del SEO: se usa en la web (React) y en vite.config.js para escribir el HTML estático
// que leen Google y los buscadores con IA antes de ejecutar JavaScript.
import { FAMILIAS } from "./familias.js";
import { BASE } from "./catalogoBase.js";
import { CONFIG_DEFAULT } from "./configDefault.js";

export const SITIO = "https://telefoxsas.com";
export const SEO_TITULO = "Mallas eslabonadas y cerramientos en Bogotá | Mallas Fox";
export const SEO_DESC = "Fábrica en Bogotá de malla eslabonada, malla en PVC a pedido, postes, alambre de púas, cables y gaviones. Cotiza por WhatsApp o chat.";

export const PREGUNTAS = [
  ["¿Dónde queda Mallas y Alambres Fox?", "En Bogotá, con dos sedes: Centro, en la Calle 12 # 15-87, y Santa Lucía, en la Cra 22 # 44 Sur - 62."],
  ["¿Fabrican la malla o solo la venden?", "Somos fabricantes. La malla eslabonada se teje en nuestra propia planta, en el hueco, calibre y altura que necesite el proyecto."],
  ["¿Manejan malla eslabonada en PVC?", "Sí. La malla en PVC se fabrica a pedido, en verde militar, verde claro, verde oscuro, azul, agua marina, amarillo, naranja, rojo, negro, blanco o gris."],
  ["¿Qué significa el calibre de una malla?", "Es el grosor del alambre. Funciona al revés: un calibre 8 es más grueso que un calibre 14."],
  ["¿Cómo cotizo un cerramiento?", "Indique los metros a cercar y la altura en el armador de cercas de la web, o escríbanos por WhatsApp o por el chat. Un asesor confirma precio, disponibilidad y transporte."],
  ["¿Qué garantía tienen los productos?", "Cubre defectos de fabricación, fallas en la galvanización, deterioro prematuro del alambre y defectos en el trenzado, según las políticas de garantía publicadas en los términos y condiciones."],
];

export const negocio = () => ({
  "@context": "https://schema.org", "@type": "HardwareStore", "@id": SITIO + "/#negocio",
  name: CONFIG_DEFAULT.titulo, legalName: "TELEFOX S.A.S.", description: SEO_DESC, url: SITIO + "/",
  logo: SITIO + "/web/logo.png", image: [SITIO + "/web/img/hero-rollos.jpg", SITIO + "/web/img/operario.jpg"],
  email: "principal@telefoxsas.com", telephone: "+573214240407", areaServed: { "@type": "Country", name: "Colombia" },
  address: { "@type": "PostalAddress", streetAddress: "Calle 12 # 15-87", addressLocality: "Bogotá", addressCountry: "CO" },
  department: [["Sede Centro", "Calle 12 # 15-87", "+573214240407"], ["Sede Santa Lucía", "Cra 22 # 44 Sur - 62", "+573107541094"]].map(([n, d, t]) => (
    { "@type": "HardwareStore", name: `${CONFIG_DEFAULT.titulo} - ${n}`, telephone: t, image: SITIO + "/web/img/hero-rollos.jpg", address: { "@type": "PostalAddress", streetAddress: d, addressLocality: "Bogotá", addressCountry: "CO" } })),
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Productos", itemListElement: FAMILIAS.flatMap(f => f.tipos.map(t => ({ "@type": "Offer", itemOffered: { "@type": "Product", name: t.n, category: f.n, ...(t.foto ? { image: SITIO + t.foto } : {}) } }))) },
});

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export const htmlEstatico = () => `<main id="seo">
<h1>${esc(CONFIG_DEFAULT.heroTitulo.replace(/\*/g, ""))}</h1>
<p>${esc(CONFIG_DEFAULT.heroSubtitulo)}</p>
<h2>Productos</h2>
${FAMILIAS.map(f => `<h3>${esc(f.n)}</h3><p>${esc(f.intro)}</p><ul>${f.tipos.map(t => `<li><b>${esc(t.n)}</b>: ${esc(t.datos.map(d => d.join(" ")).join(". "))}</li>`).join("")}</ul>`).join("\n")}
<h2>Referencias</h2>
<ul>${BASE.map(p => `<li>${esc(p.nombre)}</li>`).join("")}</ul>
<h2>Preguntas frecuentes</h2>
${PREGUNTAS.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("\n")}
<h2>Contacto</h2>
<p>TELEFOX S.A.S. (Mallas y Alambres Fox). Sede Centro: Calle 12 # 15-87, Bogotá. Teléfonos 321 424 0407 y 322 914 7720.</p>
<p>Sede Santa Lucía: Cra 22 # 44 Sur - 62, Bogotá. Teléfonos 310 754 1094 y 320 315 3731.</p>
<p><a href="/terminos">Términos y garantías</a> <a href="/privacidad">Política de datos</a></p>
</main>`;

export const llms = () => `# ${CONFIG_DEFAULT.titulo}

> ${SEO_DESC}

Sitio: ${SITIO}

## Productos
${FAMILIAS.flatMap(f => f.tipos.map(t => `- ${t.n} (${f.n}): ${t.datos.map(d => d.join(" ")).join(". ")}`)).join("\n")}

## Referencias
${BASE.map(p => `- ${p.nombre}`).join("\n")}

## Preguntas frecuentes
${PREGUNTAS.map(([q, a]) => `### ${q}\n${a}`).join("\n\n")}

## Contacto
- Sede Centro: Calle 12 # 15-87, Bogotá. Tel. 321 424 0407, 322 914 7720
- Sede Santa Lucía: Cra 22 # 44 Sur - 62, Bogotá. Tel. 310 754 1094, 320 315 3731
- Correo: principal@telefoxsas.com
`;
