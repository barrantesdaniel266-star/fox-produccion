import React, { useState, useEffect, useMemo, useRef } from "react";
import ChatCliente from "./ChatCliente.jsx";
import { CuentaPanel, useClienteWeb, guardarCotizacionCuenta, prellenarChat } from "./Cuenta.jsx";
import { Portada, Familias, Guia, Fabrica } from "./Secciones.jsx";
import Configurador from "./Configurador.jsx";
import MiTerreno from "./MiTerreno.jsx";
import FondoMalla from "./FondoMalla.jsx";
import { FAMILIAS, familiaDe } from "./familias.js";
import { buscarEn, trozos } from "../buscador.js";
import { CONFIG_DEFAULT } from "./configDefault.js";
import { money, telefonosWa, waLink, mapaEmbed, mapaRuta, fotoCategoria, catNombre, DISP } from "./webUtils.js";
import "./web.css";

// Campos que busca el motor en cada producto (el nombre pesa más que la categoría o las medidas)
const CAMPOS_WEB = [
  { id: "n", peso: 3, get: p => p.nombre },
  { id: "c", peso: 1.6, get: p => [p.categoria, catNombre(p.categoria)] },
  { id: "e", peso: 1.2, get: p => [p.calibre && `calibre ${p.calibre}`, p.calibre, p.medida, p.color] },
];
// Texto con las coincidencias resaltadas
const Marca = ({ t, q }) => trozos(t, q).map((s, i) => s.hit ? <mark key={i}>{s.t}</mark> : <React.Fragment key={i}>{s.t}</React.Fragment>);
const NUMEROS = ["", "Un", "Dos", "Tres", "Cuatro", "Cinco", "Seis"];
const CLAVE_COT = "fx-cotizacion";
const guardado = () => { try { return JSON.parse(localStorage.getItem(CLAVE_COT)) || {}; } catch { return {}; } };

const ROJO = "#E13E30";
// Íconos de línea (sin dependencias)
const Ico = ({ d, size = 22, sw = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
);
const I = {
  fab: "M3 21V9l6 4V9l6 4V5h3v16H3z",
  pin: ["M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z", "M12 7.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z"],
  box: ["M3 7l9-4 9 4v10l-9 4-9-4V7z", "M3 7l9 4 9-4M12 11v10"],
  chat: "M4 5h16v11H9l-5 4V5z",
  tel: "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z",
  ok: "M5 12l4 4 10-10",
  clock: ["M12 4a8 8 0 100 16 8 8 0 000-16z", "M12 8v4l3 2"],
  arrow: "M5 12h14M13 6l6 6-6 6",
  wa: ["M3 21l1.6-4.6A8.5 8.5 0 1112 20.5a8.4 8.4 0 01-4-1L3 21z", "M9 8.5c.5 3 2.5 5 5.5 6l1.2-1.4-1.9-1-.8.7a4 4 0 01-1.7-1.7l.7-.8-1-1.9L9 8.5z"],
};

export default function WebPublica() {
  const [data, setData] = useState({ productos: [], config: {} });
  const [cargando, setCargando] = useState(true);
  const [errCat, setErrCat] = useState("");
  const [fam, setFam] = useState("todo");
  const [cats, setCats] = useState(null);   // subconjunto de categorías dentro de la familia (null = todas)
  const [q, setQ] = useState("");
  const [calibre, setCalibre] = useState("");
  const [soloDisp, setSoloDisp] = useState(false);
  const [orden, setOrden] = useState("rel");
  const [limite, setLimite] = useState(24);
  const [prod, setProd] = useState(null);
  const [carrito, setCarrito] = useState(() => guardado().carrito || {});
  const [armados, setArmados] = useState(() => guardado().armados || []);   // cercas armadas en el configurador
  useEffect(() => { try { localStorage.setItem(CLAVE_COT, JSON.stringify({ carrito, armados })); } catch {} }, [carrito, armados]);
  const [verCarro, setVerCarro] = useState(false);
  const [chat, setChat] = useState(false);
  const [solicitud, setSolicitud] = useState(null);
  const [menu, setMenu] = useState(false);
  const [verCuenta, setVerCuenta] = useState(false);
  const cuenta = useClienteWeb();
  // Con cuenta, el chat arranca con nombre y celular ya llenos (los lee de localStorage)
  useEffect(() => { prellenarChat(cuenta.perfil); }, [cuenta.perfil]);

  // Tipografías de marca (Archivo para títulos, Inter para texto)
  useEffect(() => {
    if (document.getElementById("fx-fonts")) return;
    ["https://fonts.googleapis.com", "https://fonts.gstatic.com"].forEach(h => {
      const p = document.createElement("link"); p.rel = "preconnect"; p.href = h; if (h.includes("gstatic")) p.crossOrigin = ""; document.head.appendChild(p);
    });
    const l = document.createElement("link");
    l.id = "fx-fonts"; l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,600..900&family=Inter:wght@400;500;600;700&display=swap";
    document.head.appendChild(l);
  }, []);

  // Inventario y contenido en vivo (la CDN lo refresca cada ~10 s)
  useEffect(() => {
    let vivo = true;
    const cargar = async () => {
      try {
        const r = await fetch("/api/catalogo");
        const d = await r.json().catch(() => ({}));
        if (!vivo) return;
        if (r.ok && d.productos) { setData(d); setErrCat(""); }
        else setErrCat("No pudimos cargar el catálogo en este momento. Escríbenos y te cotizamos.");
        setCargando(false);
      } catch { if (vivo) { setErrCat("Sin conexión con el catálogo. Escríbenos y te cotizamos."); setCargando(false); } }
    };
    cargar();
    const t = setInterval(cargar, 30000);
    return () => { vivo = false; clearInterval(t); };
  }, []);

  const cfg = { ...CONFIG_DEFAULT, ...data.config };
  const sedes = (cfg.sedes && cfg.sedes.length ? cfg.sedes : CONFIG_DEFAULT.sedes);
  const waNum = (cfg.whatsapp || "").replace(/\D/g, "") || telefonosWa(sedes[0]?.telefono)[0] || "";
  const waTxt = "Hola, quiero cotizar con Mallas y Alambres Fox.";

  // SEO: título, descripción, Open Graph, canonical y datos estructurados (solo con datos que ya están en la config)
  useEffect(() => {
    const titulo = `${cfg.titulo} | Fabricantes de malla eslabonada, malla PVC, postes y alambres en Bogotá`;
    const desc = "Fabricamos y distribuimos malla eslabonada, malla PVC, postes, tubería y alambres en Bogotá. Inventario en tiempo real y cotización inmediata.";
    document.title = titulo;
    const meta = (attr, clave, valor) => {
      let m = document.head.querySelector(`meta[${attr}="${clave}"]`);
      if (!m) { m = document.createElement("meta"); m.setAttribute(attr, clave); document.head.appendChild(m); }
      m.setAttribute("content", valor);
    };
    const url = location.origin + "/";
    meta("name", "description", desc);
    meta("property", "og:type", "website"); meta("property", "og:locale", "es_CO"); meta("property", "og:site_name", cfg.titulo);
    meta("property", "og:title", titulo); meta("property", "og:description", desc); meta("property", "og:url", url);
    meta("property", "og:image", location.origin + "/web/logo.png");
    meta("name", "twitter:card", "summary");
    let can = document.head.querySelector('link[rel="canonical"]');
    if (!can) { can = document.createElement("link"); can.rel = "canonical"; document.head.appendChild(can); }
    can.href = url;
    const ic = document.querySelector('link[rel="icon"]');
    if (ic) ic.href = "/web/favicon.png";
    const tel = s => (telefonosWa(s.telefono)[0] || "").replace(/^57/, "+57");
    const redes = [cfg.instagram, cfg.facebook].filter(Boolean);
    let ld = document.getElementById("fx-ld");
    if (!ld) { ld = document.createElement("script"); ld.id = "fx-ld"; ld.type = "application/ld+json"; document.head.appendChild(ld); }
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org", "@type": "HardwareStore", "@id": url + "#negocio", name: cfg.titulo, description: desc,
      image: location.origin + "/web/logo.png", logo: location.origin + "/web/logo.png", url,
      ...(cfg.email ? { email: cfg.email } : {}), ...(tel(sedes[0]) ? { telephone: tel(sedes[0]) } : {}),
      ...(redes.length ? { sameAs: redes } : {}), areaServed: { "@type": "City", name: "Bogotá" },
      address: { "@type": "PostalAddress", streetAddress: sedes[0].direccion, addressLocality: "Bogotá", addressCountry: "CO" },
      department: sedes.map(s => ({ "@type": "HardwareStore", name: `${cfg.titulo} - ${s.nombre}`, ...(tel(s) ? { telephone: tel(s) } : {}), address: { "@type": "PostalAddress", streetAddress: s.direccion, addressLocality: "Bogotá", addressCountry: "CO" } })),
    });
  }, [cfg.titulo, cfg.email, cfg.instagram, cfg.facebook, JSON.stringify(sedes)]);

  const conteo = useMemo(() => data.productos.reduce((m, p) => ({ ...m, [p.categoria]: (m[p.categoria] || 0) + 1 }), {}), [data.productos]);
  const enFamilia = p => (fam === "todo" || familiaDe(p.categoria) === fam) && (!cats || cats.includes(p.categoria));
  const calibres = useMemo(() => [...new Set(data.productos.filter(enFamilia).map(p => p.calibre).filter(Boolean))].sort((a, b) => parseFloat(a) - parseFloat(b)), [data.productos, fam, cats]);

  // Con texto escrito, el motor ordena por relevancia y tolera tildes, plurales, sinónimos y errores de dedo
  const visibles = useMemo(() => {
    const hayQ = q.trim().length > 0;
    const base = hayQ ? buscarEn(data.productos, CAMPOS_WEB, q, { limite: 100000 }).map(r => r.item) : data.productos;
    let l = base.filter(p =>
      enFamilia(p) &&
      (!calibre || p.calibre === calibre) &&
      (!soloDisp || p.disponibilidad !== "bajo_pedido"));
    if (orden === "precio-asc") l = [...l].sort((a, b) => (a.precio || 1e12) - (b.precio || 1e12));
    else if (orden === "precio-desc") l = [...l].sort((a, b) => (b.precio || 0) - (a.precio || 0));
    else if (orden === "nombre") l = [...l].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), "es"));
    return l;   // "rel": con texto, orden de relevancia; sin texto, el orden del catálogo
  }, [data.productos, fam, cats, q, calibre, soloDisp, orden]);
  useEffect(() => { setLimite(24); }, [fam, cats, q, calibre, soloDisp, orden]);

  const lineas = data.productos.filter(p => carrito[p.id] > 0).map(p => ({ p, n: carrito[p.id] }));
  const nCot = lineas.length + armados.length;
  const total = lineas.reduce((s, { p, n }) => s + (p.precio ? p.precio * n : 0), 0);
  const sinPrecio = lineas.some(({ p }) => !p.precio) || armados.length > 0;
  const cambiar = (id, d) => setCarrito(c => {
    const n = Math.max(0, Math.floor((c[id] || 0) + d));
    const x = { ...c }; if (n) x[id] = n; else delete x[id]; return x;
  });
  const textoCot = () => {
    const l = lineas.map(({ p, n }) => `• ${n} ${p.unidad}: ${p.nombre}${p.precio ? ` (${money(p.precio)}/${p.unidad})` : " (a cotizar)"}`).join("\n");
    return `Solicito cotización:\n${[...armados.map(a => "• " + a.texto), l].filter(Boolean).join("\n")}\n${total ? `Estimado referencial: ${money(total)}${sinPrecio ? " + ítems a cotizar" : ""}` : "Precios por confirmar"}`;
  };
  const pedirChat = () => {
    // Con cuenta, además del chat se guarda el registro en «Mis cotizaciones» (sin cuenta todo sigue igual)
    guardarCotizacionCuenta(cuenta.user, cuenta.perfil, textoCot(), lineas.map(({ p, n }) => ({ id: p.id, nombre: p.nombre, cant: n, unidad: p.unidad || "", precio: p.precio || 0 })).concat(armados.map(a => ({ id: a.id, nombre: a.nombre, cant: 1, unidad: "cerca", precio: 0 }))));
    setSolicitud({ n: Date.now(), texto: textoCot() }); setVerCarro(false); setChat(true);
  };

  // Escape cierra ventanas y menú; el fondo no se desplaza con una ventana abierta
  useEffect(() => {
    const f = e => { if (e.key === "Escape") { setProd(null); setVerCarro(false); setMenu(false); } };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);
  useEffect(() => {
    document.body.style.overflow = prod || verCarro ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [prod, verCarro]);

  const ir = id => { setMenu(false); setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 30); };
  const verFamilia = (k, t) => { setFam(k); setCats(t ? t.cats : null); setCalibre(""); setQ(""); ir("catalogo"); };
  const preguntar = texto => { setSolicitud({ n: Date.now(), texto }); setChat(true); };
  const agregarCerca = (texto, nombre) => { setArmados(a => [...a, { id: "cerca-" + Date.now(), texto, nombre }]); setVerCarro(true); };
  const tituloHero = String(cfg.heroTitulo || "").replace(/\*/g, "");

  return (
    <div className="fx">
      {cfg.banner && <div className="aviso">{cfg.banner}</div>}
      <div className="top">
        <div className="wrap">
          <span>Fabricantes en Bogotá · <b>{sedes.map(s => s.nombre.replace(/^Sede /, "")).join(" y ")}</b></span>
          <span>
            {waNum && <a href={waLink(waNum, waTxt)} target="_blank" rel="noreferrer">WhatsApp <b>+57 {waNum.replace(/^57/, "").replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3")}</b></a>}
            {cfg.horario && <> · {cfg.horario}</>}
          </span>
        </div>
      </div>

      <header className="hd">
        <div className="wrap">
          <a href="#inicio" className="logo"><img src="/web/logo.png" alt={cfg.titulo} width="150" height="46" /></a>
          <nav id="menu-nav" aria-label="Principal" className={"nav" + (menu ? " open" : "")}>
            {[["productos", "Productos"], ["armar", "Armar cerca"], ["pvc", "PVC"], ["guia", "Guía"], ["catalogo", "Disponibles"], ["sedes", "Sedes"]].map(([h, t]) => <a key={h} href={"#" + h} onClick={() => setMenu(false)}>{t}</a>)}
          </nav>
          <div className="acts">
            {waNum && <a className="btn wa sm" href={waLink(waNum, waTxt)} target="_blank" rel="noreferrer"><Ico d={I.wa} size={18} /> WhatsApp</a>}
            <button className="btn line sm" onClick={() => setVerCuenta(true)} aria-label={cuenta.user ? "Mi cuenta" : "Ingresar o crear cuenta"}>{cuenta.user ? "Mi cuenta" : "Ingresar"}</button>
            <button className="btn red sm cot-btn" onClick={() => setVerCarro(true)}>Cotización {nCot > 0 && <span className="n" aria-label={`${nCot} en la cotización`}>{nCot}</span>}</button>
            <button className="burger" onClick={() => setMenu(m => !m)} aria-label={menu ? "Cerrar menú" : "Abrir menú"} aria-expanded={menu} aria-controls="menu-nav">{menu ? "×" : "☰"}</button>
          </div>
        </div>
      </header>

      <Portada titulo={tituloHero} texto={cfg.heroSubtitulo} onArmar={() => ir("armar")} onVer={() => ir("productos")} waHref={waNum && waLink(waNum, waTxt)} />

      <Familias conteo={conteo} onVer={verFamilia} onArmar={() => ir("armar")} onPVC={() => ir("pvc")} onCotizar={n => preguntar(`Quiero cotizar: ${n}.`)} />

      <section className="sec gray" id="pvc">
        <div className="wrap">
          <h2 className="h2">Tu malla en PVC, en tu terreno</h2>
          <p className="lead">La fabricamos a pedido. Sube una foto, pon la malla donde la quieres, elige el color y pide tu cotización con lo que sepas.</p>
          <MiTerreno onAgregar={agregarCerca} onChat={preguntar} />
        </div>
      </section>

      <section className="sec oscura" id="armar">
        <FondoMalla />
        <div className="wrap">
          <h2 className="h2">Arma tu cerca</h2>
          <p className="lead">Elige las medidas y el acabado. El dibujo y la lista de materiales cambian al instante.</p>
          <Configurador onAgregar={agregarCerca} onChat={preguntar} />
        </div>
      </section>

      <Guia />

      <section className="sec" id="catalogo">
        <div className="wrap">
          <div><h2 className="h2">Disponibles hoy</h2><p className="lead">Agrega lo que necesitas a tu cotización y un asesor confirma precio final, existencias y despacho.</p></div>
          <div className="filtros">
            <div className="chips" role="group" aria-label="Familia">
              {[["todo", "Todo"], ...FAMILIAS.map(f => [f.k, f.n])].map(([k, n]) => <button key={k} className={fam === k && !cats ? "on" : ""} aria-pressed={fam === k && !cats} onClick={() => { setFam(k); setCats(null); setCalibre(""); }}>{n}</button>)}
              {cats && <button className="on" onClick={() => setCats(null)} aria-label="Quitar filtro de producto">{catNombre(cats[0])} ×</button>}
            </div>
            {calibres.length > 0 && <select className="inp" aria-label="Calibre" value={calibre} onChange={e => setCalibre(e.target.value)}><option value="">Todos los calibres</option>{calibres.map(c => <option key={c} value={c}>Cal {c}</option>)}</select>}
            <label className="chk"><input type="checkbox" checked={soloDisp} onChange={e => setSoloDisp(e.target.checked)} /> Solo en existencia</label>
          </div>
            <div>
              <div className="toolbar">
                <div className="busq" role="search">
                  <input className="inp" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar producto, calibre, medida…" aria-label="Buscar en el catálogo" autoComplete="off" spellCheck="false" />
                  {q && <button type="button" className="busq-x" aria-label="Borrar búsqueda" onClick={() => setQ("")}>×</button>}
                </div>
                <select className="inp" value={orden} onChange={e => setOrden(e.target.value)} aria-label="Ordenar productos">
                  <option value="rel">{q.trim() ? "Más relevantes" : "Orden del catálogo"}</option><option value="nombre">Nombre (A-Z)</option><option value="precio-asc">Menor precio</option><option value="precio-desc">Mayor precio</option>
                </select>
              </div>
              {cargando && <div className="count">Cargando catálogo…</div>}
              {errCat && <div className="count" style={{ color: "#b91c1c" }}>{errCat}</div>}
              {!cargando && !errCat && <div className="count" role="status" aria-live="polite">{visibles.length} producto{visibles.length === 1 ? "" : "s"}{q.trim() ? <> para «<b>{q.trim()}</b>»</> : null}{visibles.length > limite ? ` · mostrando ${limite}` : ""}</div>}
              {!cargando && !errCat && visibles.length === 0 && (
                <div style={{ background: "#fff", border: "1px solid var(--line)", borderRadius: 6, padding: 36, textAlign: "center" }}>
                  <p style={{ margin: "0 0 16px" }}>No encontramos productos con esos filtros. Cuéntanos qué necesitas y te cotizamos a la medida.</p>
                  <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                    {(q || calibre || soloDisp || fam !== "todo") && <button className="btn line" onClick={() => { setQ(""); setCalibre(""); setSoloDisp(false); setFam("todo"); setCats(null); }}>Quitar filtros</button>}
                    <button className="btn red" onClick={() => setChat(true)}>Hablar con un asesor</button>
                  </div>
                </div>
              )}
              <div className="pgrid">
                {visibles.slice(0, limite).map(p => {
                  const d = DISP[p.disponibilidad] || DISP.bajo_pedido;
                  const spec = [p.calibre && `Cal ${p.calibre}`, p.medida, p.color].filter(Boolean).join(" · ");
                  return (
                    <article key={p.id} className="pc">
                      <button className="ph" onClick={() => setProd(p)} aria-label={`Ver ${p.nombre}`}>
                        <span className={"badge " + d.cls}>{d.t}</span>
                        {p.imagen ? <img className="foto" src={p.imagen} alt={p.nombre} width="400" height="300" loading="lazy" decoding="async" />
                          : <div className="spec"><div className="k">{p.calibre ? `Cal ${p.calibre}` : catNombre(p.categoria)}</div><div className="m">{p.medida || p.color || catNombre(p.categoria)}</div></div>}
                      </button>
                      <div className="bd">
                        <div className="ct">{catNombre(p.categoria)}</div>
                        <button className="nm" onClick={() => setProd(p)}><Marca t={p.nombre} q={q} /></button>
                        {spec && <div className="spc"><Marca t={spec} q={q} /></div>}
                        <div className="pr">{p.precio ? <>{money(p.precio)} <small>/ {p.unidad}</small></> : <span className="cq">Precio por cotización</span>}</div>
                        <button className="btn dark sm" onClick={() => cambiar(p.id, 1)}>{carrito[p.id] ? `En cotización (${carrito[p.id]}) · +1` : "Agregar a cotización"}</button>
                      </div>
                    </article>
                  );
                })}
              </div>
              {visibles.length > limite && (
                <div className="vermas">
                  <button className="btn line" onClick={() => setLimite(l => l + 24)}>Ver más productos</button>
                  <button className="btn dark" onClick={() => setLimite(visibles.length)}>Mostrar los {visibles.length}</button>
                </div>
              )}
            </div>
        </div>
      </section>

      <Fabrica texto={cfg.nosotros} />

      <section className="sec" id="sedes">
        <div className="wrap">
          <div><h2 className="h2">Visítanos en Bogotá</h2><p className="lead">{sedes.length > 1 ? `${NUMEROS[sedes.length] || sedes.length} puntos` : "Un punto"} de atención con inventario y asesores.</p></div>
          <div className="sedes">
            {sedes.map((s, i) => {
              const tels = telefonosWa(s.telefono);
              return (
                <div className="sede" key={i}>
                  <iframe width="600" height="300" title={`Mapa ${s.nombre}`} src={mapaEmbed(s.direccion, cfg.ciudad)} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                  <div className="bd">
                    <h3>{s.nombre}</h3>
                    <div className="ln"><i><Ico d={I.pin} size={18} /></i><span>{s.direccion}, {cfg.ciudad.split(",")[0]}</span></div>
                    <div className="ln"><i><Ico d={I.tel} size={18} /></i><span>{s.telefono}</span></div>
                    {s.horario && <div className="ln"><i><Ico d={I.clock} size={18} /></i><span>{s.horario}</span></div>}
                    <div className="acts">
                      <a className="btn red sm" href={mapaRuta(s.direccion, cfg.ciudad)} target="_blank" rel="noreferrer">Cómo llegar</a>
                      {tels[0] && <a className="btn wa sm" href={waLink(tels[0], `Hola, escribo desde la web. Quiero información de la ${s.nombre}.`)} target="_blank" rel="noreferrer">WhatsApp</a>}
                      {tels[0] && <a className="btn line sm" href={`tel:+${tels[0]}`}>Llamar</a>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="ft">
        <div className="wrap">
          <div className="cols">
            <div><img className="lg" src="/web/logo.png" alt={cfg.titulo} width="162" height="54" loading="lazy" /><p style={{ fontSize: 14, maxWidth: 320 }}>Fabricantes de malla eslabonada, postes, tubería y alambres en Bogotá.</p></div>
                        <div><h4>Contacto</h4>{waNum && <a href={waLink(waNum, waTxt)} target="_blank" rel="noreferrer">WhatsApp</a>}{cfg.email && <a href={`mailto:${cfg.email}`}>{cfg.email}</a>}{cfg.instagram && <a href={cfg.instagram} target="_blank" rel="noreferrer">Instagram</a>}{cfg.facebook && <a href={cfg.facebook} target="_blank" rel="noreferrer">Facebook</a>}<a href="#" onClick={e => { e.preventDefault(); setChat(true); }}>Chat con un asesor</a></div>
            <div><h4>Sedes</h4>{sedes.map(s => <a key={s.nombre} href="#sedes">{s.nombre}<br /><span style={{ fontSize: 12, color: "#8a8789" }}>{s.direccion}</span></a>)}</div>
          </div>
          <div className="cp"><span>© {new Date().getFullYear()} {cfg.titulo}. Todos los derechos reservados.</span><span><a href="/terminos#garantia">Garantía</a><a href="/privacidad">Política de datos personales</a> · <a href="/terminos">Términos y condiciones</a></span></div>
        </div>
        <div className="band" />
      </footer>

      <div className="barra">
        <button onClick={() => ir("armar")}>Armar cerca</button>
        {waNum && <a href={waLink(waNum, waTxt)} target="_blank" rel="noreferrer">WhatsApp</a>}
        <button className="r" onClick={() => setVerCarro(true)}>Cotización{nCot > 0 && ` (${nCot})`}</button>
      </div>
      {waNum && <a className="wa-f" href={waLink(waNum, waTxt)} target="_blank" rel="noreferrer" aria-label="Escribir por WhatsApp"><Ico d={I.wa} size={28} /></a>}

      {prod && (
        <div className="ov" onClick={() => setProd(null)}>
          <div className="pm" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={prod.nombre}>
            <div className="im"><img src={prod.imagen || fotoCategoria(prod.categoria)} alt={prod.nombre} width="800" height="600" decoding="async" /></div>
            <div className="info">
              <button className="x" onClick={() => setProd(null)} aria-label="Cerrar">×</button>
              <div className="eyebrow" style={{ marginBottom: 0 }}>{catNombre(prod.categoria)}</div>
              <h3>{prod.nombre}</h3>
              <table><tbody>
                {[["Calibre", prod.calibre], ["Medida", prod.medida], ["Color", prod.color], ["Unidad", prod.unidad], ["Disponibilidad", (DISP[prod.disponibilidad] || DISP.bajo_pedido).t], ["Precio", prod.precio ? `${money(prod.precio)} / ${prod.unidad} (IVA incl.)` : "Por cotización"]]
                  .filter(r => r[1]).map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}
              </tbody></table>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <div className="qty"><button aria-label="Quitar uno" onClick={() => cambiar(prod.id, -1)}>−</button><input readOnly aria-label="Cantidad" value={carrito[prod.id] || 0} /><button aria-label="Agregar uno" onClick={() => cambiar(prod.id, 1)}>+</button></div>
                <button className="btn red" onClick={() => { if (!carrito[prod.id]) cambiar(prod.id, 1); setProd(null); setVerCarro(true); }}>Agregar a cotización</button>
              </div>
              {waNum && <a className="btn wa sm" style={{ marginTop: 14 }} href={waLink(waNum, `Hola, me interesa: ${prod.nombre}`)} target="_blank" rel="noreferrer">Consultar por WhatsApp</a>}
            </div>
          </div>
        </div>
      )}

      {verCarro && (
        <div className="ov right" onClick={() => setVerCarro(false)}>
          <div className="drawer" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Tu cotización">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3>Tu cotización</h3>
              <button onClick={() => setVerCarro(false)} style={{ background: "none", border: 0, fontSize: 30, color: "var(--ink)" }} aria-label="Cerrar">×</button>
            </div>
            {nCot === 0 && <p style={{ color: "var(--mut)" }}>Aún no agregas nada. Arma tu cerca o elige un producto disponible.</p>}
            {armados.map(a => (
              <div key={a.id} className="ln-c">
                <pre>{a.texto}</pre>
                <button className="cu-link" onClick={() => setArmados(x => x.filter(y => y.id !== a.id))}>Quitar</button>
              </div>
            ))}
            {lineas.map(({ p, n }) => (
              <div key={p.id} className="ln-c">
                <div className="nm">{p.nombre}</div>
                <div className="ctl">
                  <div className="qty"><button aria-label="Quitar uno" onClick={() => cambiar(p.id, -1)}>−</button>
                    <input aria-label={`Cantidad de ${p.nombre}`} value={n} inputMode="numeric" onChange={e => setCarrito(c => ({ ...c, [p.id]: Math.max(0, parseInt(e.target.value) || 0) }))} />
                    <button aria-label="Agregar uno" onClick={() => cambiar(p.id, 1)}>+</button></div>
                  <span style={{ color: "var(--mut)", fontSize: 13 }}>{p.unidad}</span>
                  <span style={{ marginLeft: "auto", fontWeight: 700, color: "var(--ink)" }}>{p.precio ? money(p.precio * n) : "A cotizar"}</span>
                </div>
              </div>
            ))}
            {nCot > 0 && (
              <div style={{ marginTop: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Archivo,sans-serif", fontWeight: 800, fontSize: 22, color: "var(--ink)" }}><span>Estimado</span><span>{total ? money(total) : "Por cotizar"}</span></div>
                <p style={{ fontSize: 12, color: "var(--mut)", margin: "6px 0 18px" }}>Valor referencial con IVA incluido{sinPrecio ? ", sin los ítems por cotizar" : ""}. Un asesor confirma precio final, existencias y despacho.</p>
                <div style={{ display: "grid", gap: 10 }}>
                  <button className="btn red" onClick={pedirChat}>Enviar a un asesor (chat)</button>
                  {waNum && <a className="btn wa" href={waLink(waNum, textoCot())} target="_blank" rel="noreferrer">Enviar por WhatsApp</a>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <CuentaPanel abierto={verCuenta} cerrar={() => setVerCuenta(false)} cuenta={cuenta} />
      <ChatCliente abierto={chat} setAbierto={setChat} solicitud={solicitud} color={ROJO} />
    </div>
  );
}
