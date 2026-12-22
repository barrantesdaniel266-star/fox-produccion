import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { negocio, htmlEstatico, llms, SITIO, SEO_TITULO, SEO_DESC } from './src/web/seo.js'

// Escribe el SEO de la web pública en el HTML final, y genera llms.txt, robots.txt y sitemap.xml.
const seo = () => ({
  name: 'fox-seo',
  // "pre": antes de que Vite lea las direcciones del HTML.
  transformIndexHtml: { order: 'pre', handler: html => html
    .replaceAll('%SEO_TITULO%', SEO_TITULO)
    .replaceAll('%SEO_DESC%', SEO_DESC)
    .replaceAll('%SITIO%', SITIO)
    .replace('%SEO_LD%', JSON.stringify(negocio()).replace(/</g, '\\u003c'))
    .replace('<!--SEO_HTML-->', htmlEstatico()) },
  generateBundle() {
    const archivo = (fileName, source) => this.emitFile({ type: 'asset', fileName, source })
    archivo('llms.txt', llms())
    archivo('robots.txt', `User-agent: *\nAllow: /\nDisallow: /sistema\n\nSitemap: ${SITIO}/sitemap.xml\n`)
    archivo('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/terminos', '/privacidad'].map(p => `<url><loc>${SITIO}${p}</loc></url>`).join('\n')}\n</urlset>\n`)
  },
})

export default defineConfig({ plugins: [react(), seo()] })
