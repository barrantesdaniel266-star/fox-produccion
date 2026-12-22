// Misma lógica que Atlanta: la raíz del dominio es la web pública; el sistema interno vive en /sistema
// (o en un subdominio sistema.<dominio> si algún día hay dominio propio). /web sigue funcionando como web pública.
const { hostname, pathname } = window.location;
export const esSistema = /^sistema\./i.test(hostname) || pathname === "/sistema" || pathname.startsWith("/sistema/");
export const esWebPublica = !esSistema;
