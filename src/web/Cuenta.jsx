// Cuenta OPCIONAL del cliente de la web (correo y contraseña). Sesión separada (app Firebase "cuenta")
// de la del personal (SSO) y del chat anónimo: no afecta a ninguna de las dos.
import React, { useState, useEffect } from "react";
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile, sendPasswordResetEmail } from "firebase/auth";
import { collection, query, where, onSnapshot, doc, getDoc, setDoc, updateDoc, addDoc } from "firebase/firestore";
import { authCuenta, dbCuenta, mensajeError } from "../firebase.js";
import { Consentimiento, registrarConsentimiento } from "./datosLegales.jsx";

const LS_DATOS = "fox_chat_datos"; // mismo formato que usa el chat: { nombre, celular }

/**
 * Hook para cualquier componente de la web (p. ej. el chat) que necesite saber si hay un cliente con cuenta.
 * Devuelve { user, perfil, setPerfil }:
 *   user   = undefined (cargando) | null (sin cuenta) | { uid, email, displayName }
 *   perfil = null | { nombre, celular, email, tipoPersona, docTipo, docNumero }
 */
export function useClienteWeb() {
  const [user, setUser] = useState(undefined);
  const [perfil, setPerfil] = useState(null);
  useEffect(() => onAuthStateChanged(authCuenta, async u => {
    setUser(u ? { uid: u.uid, email: u.email, displayName: u.displayName } : null);
    if (!u) { setPerfil(null); return; }
    try {
      const s = await getDoc(doc(dbCuenta, "usuariosWeb", u.uid));
      setPerfil(s.exists() ? s.data() : null);
      if (s.exists()) updateDoc(doc(dbCuenta, "usuariosWeb", u.uid), { ultimoAcceso: Date.now() }).catch(() => {});
    } catch { setPerfil(null); }
  }), []);
  return { user, perfil, setPerfil };
}

// Guarda el registro de una cotización del cliente con cuenta. Nunca lanza: si falla, el chat sigue igual.
export async function guardarCotizacionCuenta(user, perfil, texto, items) {
  if (!user) return;
  try {
    await addDoc(collection(dbCuenta, "cotizacionesWeb"), {
      uid: user.uid, nombre: String(perfil?.nombre || user.displayName || "").slice(0, 80),
      celular: String(perfil?.celular || "").slice(0, 30), email: String(user.email || "").slice(0, 120),
      items: items.slice(0, 50), texto: String(texto).slice(0, 2000), estado: "nueva", origen: "web", ts: Date.now(),
    });
  } catch (e) { console.warn("No se guardó la cotización en la cuenta", e); }
}

// Deja nombre y celular de la cuenta listos para el chat (el chat los lee de localStorage)
export function prellenarChat(perfil) {
  if (!perfil) return;
  try {
    const prev = JSON.parse(localStorage.getItem(LS_DATOS) || "{}");
    localStorage.setItem(LS_DATOS, JSON.stringify({ nombre: prev.nombre || perfil.nombre || "", celular: prev.celular || perfil.celular || "" }));
  } catch {}
}

const ERRORES = {
  "auth/invalid-credential": "Correo o contraseña incorrectos.",
  "auth/wrong-password": "Correo o contraseña incorrectos.",
  "auth/user-not-found": "Correo o contraseña incorrectos.",
  "auth/email-already-in-use": "Ya existe una cuenta con ese correo. Ingresa con tu contraseña.",
  "auth/weak-password": "La contraseña necesita al menos 6 caracteres.",
  "auth/invalid-email": "Revisa el correo, parece incompleto.",
  "auth/missing-password": "Escribe tu contraseña.",
  "auth/too-many-requests": "Demasiados intentos. Espera unos minutos.",
  "auth/network-request-failed": "Sin conexión. Revisa internet e intenta de nuevo.",
  "auth/operation-not-allowed": "El registro con correo aún no está activo. Escríbenos por el chat.",
};
const msg = e => ERRORES[e?.code] || (e?.code?.startsWith("auth/") ? "No pudimos completar la acción. Intenta de nuevo." : mensajeError(e, "No pudimos completar la acción."));
const fecha = ts => ts ? new Date(ts).toLocaleDateString("es-CO", { timeZone: "America/Bogota", day: "2-digit", month: "short", year: "numeric" }) : "";
const DOMINIO_INTERNO = /@telefoxsas\.com$/i;

function Acceso({ cuenta }) {
  const [modo, setModo] = useState("entrar"); // entrar | crear | clave
  const [f, setF] = useState({ nombre: "", celular: "", correo: "", clave: "", tipoPersona: "persona", docTipo: "CC", docNumero: "" });
  const [err, setErr] = useState(""); const [ok, setOk] = useState(""); const [ocupado, setOcupado] = useState(false);
  const set = k => e => setF(x => ({ ...x, [k]: e.target.value }));
  const [acepto, setAcepto] = useState(false);
  const [ofertas, setOfertas] = useState(false);
  const cambiar = m => { setModo(m); setErr(""); setOk(""); };

  const enviar = async e => {
    e.preventDefault(); setErr(""); setOk("");
    const mail = f.correo.trim().toLowerCase();
    if (!mail) return setErr("Escribe tu correo.");
    setOcupado(true);
    try {
      if (modo === "clave") {
        await sendPasswordResetEmail(authCuenta, mail);
        setOk("Si el correo tiene cuenta, te enviamos un enlace para cambiar la contraseña. Revisa también el spam.");
      } else if (modo === "entrar") {
        await signInWithEmailAndPassword(authCuenta, mail, f.clave);
      } else {
        if (f.nombre.trim().length < 2) throw { code: "x-nombre" };
        if (!acepto) throw { code: "x-acepto" };
        if (DOMINIO_INTERNO.test(mail)) throw { code: "x-interno" };
        if (!/^[0-9A-Za-z.\- ]{0,30}$/.test(f.docNumero)) throw { code: "x-doc" };
        const c = await createUserWithEmailAndPassword(authCuenta, mail, f.clave);
        await updateProfile(c.user, { displayName: f.nombre.trim() });
        const p = { nombre: f.nombre.trim(), celular: f.celular.trim().slice(0, 30), email: mail, tipoPersona: f.tipoPersona, docTipo: f.tipoPersona === "empresa" ? "NIT" : f.docTipo, docNumero: f.docNumero.trim(), creadoTs: Date.now(), ultimoAcceso: Date.now() };
        await setDoc(doc(dbCuenta, "usuariosWeb", c.user.uid), p);
        await registrarConsentimiento(c.user.uid, "cuenta-web", ofertas);
        cuenta.setPerfil(p);
      }
    } catch (x) {
      setErr(x.code === "x-nombre" ? "Escribe tu nombre." : x.code === "x-acepto" ? "Para crear la cuenta debes autorizar el tratamiento de tus datos." : x.code === "x-interno" ? "Ese correo es del personal de Fox. Usa tu correo personal." : x.code === "x-doc" ? "El documento solo admite letras, números, puntos y guiones." : msg(x));
    }
    setOcupado(false);
  };

  return (
    <form className="cu-f" onSubmit={enviar} noValidate>
      {modo !== "clave" && <div className="cu-tabs" role="group" aria-label="Tipo de acceso">
        <button type="button" aria-pressed={modo === "entrar"} className={modo === "entrar" ? "on" : ""} onClick={() => cambiar("entrar")}>Ingresar</button>
        <button type="button" aria-pressed={modo === "crear"} className={modo === "crear" ? "on" : ""} onClick={() => cambiar("crear")}>Crear cuenta</button>
      </div>}
      {modo === "clave" && <p className="cu-n">Escribe tu correo y te enviamos un enlace para elegir una contraseña nueva.</p>}
      {modo === "crear" && <>
        <label>Nombre<input value={f.nombre} onChange={set("nombre")} maxLength={80} autoComplete="name" /></label>
        <label>Celular o WhatsApp<input value={f.celular} onChange={set("celular")} inputMode="tel" maxLength={30} autoComplete="tel" /></label>
        <label>Eres<select value={f.tipoPersona} onChange={set("tipoPersona")}><option value="persona">Persona</option><option value="empresa">Empresa</option></select></label>
        <div className="cu-fila">
          {f.tipoPersona === "persona" && <label>Documento<select value={f.docTipo} onChange={set("docTipo")}><option>CC</option><option>CE</option><option>Pasaporte</option></select></label>}
          <label>{f.tipoPersona === "empresa" ? "NIT" : "Número"} (opcional)<input value={f.docNumero} onChange={set("docNumero")} maxLength={30} inputMode="text" /></label>
        </div>
      </>}
      <label>Correo<input type="email" value={f.correo} onChange={set("correo")} autoComplete="email" /></label>
      {modo !== "clave" && <label>Contraseña<input type="password" value={f.clave} onChange={set("clave")} autoComplete={modo === "entrar" ? "current-password" : "new-password"} /></label>}
      {modo === "crear" && <Consentimiento acepto={acepto} setAcepto={setAcepto} ofertas={ofertas} setOfertas={setOfertas} />}
      {err && <p className="cu-e" role="alert">{err}</p>}
      {ok && <p className="cu-o" role="status">{ok}</p>}
      <button className="btn red" disabled={ocupado}>{ocupado ? "Un momento…" : modo === "entrar" ? "Ingresar" : modo === "crear" ? "Crear mi cuenta" : "Enviar enlace"}</button>
      {modo === "entrar" && <button type="button" className="cu-link" onClick={() => cambiar("clave")}>Olvidé mi contraseña</button>}
      {modo === "clave" && <button type="button" className="cu-link" onClick={() => cambiar("entrar")}>Volver a ingresar</button>}
      <p className="cu-n">La cuenta es opcional: puedes cotizar y chatear sin ingresar. Con cuenta se llenan tus datos solos y guardas el historial de tus cotizaciones.</p>
    </form>
  );
}

function PerfilForm({ cuenta }) {
  const { user, perfil, setPerfil } = cuenta;
  const [f, setF] = useState({ nombre: "", celular: "", tipoPersona: "persona", docTipo: "CC", docNumero: "" });
  const [m, setM] = useState(""); const [ocupado, setOcupado] = useState(false);
  useEffect(() => { if (perfil) setF({ nombre: perfil.nombre || "", celular: perfil.celular || "", tipoPersona: perfil.tipoPersona || "persona", docTipo: perfil.docTipo || "CC", docNumero: perfil.docNumero || "" }); }, [perfil]);
  const set = k => e => setF(x => ({ ...x, [k]: e.target.value }));
  const guardar = async e => {
    e.preventDefault(); setM("");
    if (f.nombre.trim().length < 2) return setM("Escribe tu nombre.");
    if (!/^[0-9A-Za-z.\- ]{0,30}$/.test(f.docNumero)) return setM("El documento solo admite letras, números, puntos y guiones.");
    setOcupado(true);
    const p = { nombre: f.nombre.trim(), celular: f.celular.trim().slice(0, 30), tipoPersona: f.tipoPersona, docTipo: f.tipoPersona === "empresa" ? "NIT" : f.docTipo, docNumero: f.docNumero.trim(), ultimoAcceso: Date.now() };
    try {
      if (perfil) await updateDoc(doc(dbCuenta, "usuariosWeb", user.uid), p);
      else await setDoc(doc(dbCuenta, "usuariosWeb", user.uid), { ...p, email: (user.email || "").toLowerCase(), creadoTs: Date.now() });
      setPerfil({ ...perfil, ...p, email: user.email }); setM("Datos guardados.");
    } catch (x) { setM(msg(x)); }
    setOcupado(false);
  };
  return (
    <form className="cu-f" onSubmit={guardar}>
      <label>Nombre<input value={f.nombre} onChange={set("nombre")} maxLength={80} autoComplete="name" /></label>
      <label>Celular o WhatsApp<input value={f.celular} onChange={set("celular")} inputMode="tel" maxLength={30} autoComplete="tel" /></label>
      <label>Eres<select value={f.tipoPersona} onChange={set("tipoPersona")}><option value="persona">Persona</option><option value="empresa">Empresa</option></select></label>
      <div className="cu-fila">
        {f.tipoPersona === "persona" && <label>Documento<select value={f.docTipo} onChange={set("docTipo")}><option>CC</option><option>CE</option><option>Pasaporte</option></select></label>}
        <label>{f.tipoPersona === "empresa" ? "NIT" : "Número"}<input value={f.docNumero} onChange={set("docNumero")} maxLength={30} /></label>
      </div>
      {m && <p className={m === "Datos guardados." ? "cu-o" : "cu-e"} role="status">{m}</p>}
      <button className="btn dark" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar mis datos"}</button>
    </form>
  );
}

function Cotizaciones({ user }) {
  const [cots, setCots] = useState(null);
  useEffect(() => onSnapshot(query(collection(dbCuenta, "cotizacionesWeb"), where("uid", "==", user.uid)),
    s => setCots(s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.ts || 0) - (a.ts || 0))), () => setCots([])), [user.uid]);
  if (cots === null) return <p className="cu-n">Cargando…</p>;
  if (!cots.length) return <p className="cu-n">Aún no has enviado cotizaciones con tu cuenta. Agrega productos a tu cotización y envíala a un asesor.</p>;
  return (
    <ul className="cu-l">
      {cots.map(c => (
        <li key={c.id}><details>
          <summary><span><b>COT-{c.id.slice(0, 6).toUpperCase()}</b> <small>{fecha(c.ts)}</small></span><span className="cu-est">{c.estado === "nueva" ? "Enviada" : c.estado === "descartada" ? "Cerrada" : c.estado}</span></summary>
          <pre>{c.texto}</pre>
        </details></li>
      ))}
    </ul>
  );
}

export function CuentaPanel({ abierto, cerrar, cuenta }) {
  const { user } = cuenta;
  const [vista, setVista] = useState("cots"); // cots | datos
  useEffect(() => {
    if (!abierto) return;
    const f = e => { if (e.key === "Escape") cerrar(); };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [abierto, cerrar]);
  if (!abierto) return null;
  return (
    <div className="ov right" onClick={cerrar}>
      <div className="drawer cu" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={user ? "Mi cuenta" : "Ingresar"}>
        <div className="cu-top">
          <h3>{user ? "Mi cuenta" : "Ingresar"}</h3>
          <button onClick={cerrar} aria-label="Cerrar">×</button>
        </div>
        {user === undefined && <p className="cu-n">Cargando…</p>}
        {user === null && <Acceso cuenta={cuenta} />}
        {user && <>
          <p className="cu-quien"><b>{cuenta.perfil?.nombre || user.displayName || "Cliente"}</b><span>{user.email}</span></p>
          <div className="cu-tabs" role="group" aria-label="Secciones">
            <button type="button" aria-pressed={vista === "cots"} className={vista === "cots" ? "on" : ""} onClick={() => setVista("cots")}>Mis cotizaciones</button>
            <button type="button" aria-pressed={vista === "datos"} className={vista === "datos" ? "on" : ""} onClick={() => setVista("datos")}>Mis datos</button>
          </div>
          {vista === "cots" ? <Cotizaciones user={user} /> : <PerfilForm cuenta={cuenta} />}
          <button className="btn line" style={{ marginTop: "auto" }} onClick={() => signOut(authCuenta)}>Cerrar sesión</button>
        </>}
      </div>
    </div>
  );
}
