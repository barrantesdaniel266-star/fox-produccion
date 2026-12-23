import React, { useState, useEffect, useRef, useMemo } from "react";
import { Consentimiento, VERSION_POLITICA } from "./datosLegales.jsx";
import { signInAnonymously } from "firebase/auth";
import { collection, doc, setDoc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import { db, auth } from "../firebase.js";
import { TarjetaDoc } from "../chatDoc.jsx";
import { soloHora, conDias, sonar, TextoEnlaces, TarjetaProducto, ESTILOS_CHAT } from "../chatComun.jsx";

// Chat del visitante con las asesoras. Sesión anónima de Firebase (invisible); la conversación
// y los mensajes quedan atados a ese uid por las reglas de Firestore. Los mensajes que no alcanzan
// a salir (sin red) quedan guardados en este navegador y se reintentan solos al volver la conexión.
const LS = "fox_chat_conv";
const LS_VISTO = "fox_chat_visto";
const LS_PEND = "fox_chat_pend";
const LS_DATOS = "fox_chat_datos";
const leerJ = (k, def) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? def; } catch { return def; } };
const guardarJ = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const leer = () => leerJ(LS, null);
const guardar = v => guardarJ(LS, v);
const SUGERENCIAS = ["Quiero una cotización", "¿Tienen disponible malla eslabonada?", "Necesito postes y accesorios", "Quiero hablar con una asesora"];
const ESPERA_MS = 12000;

export default function ChatCliente({ abierto, setAbierto, solicitud, color }) {
  const [conv, setConv] = useState(leer);
  const datosPrev = leerJ(LS_DATOS, {});
  const [nombre, setNombre] = useState(datosPrev.nombre || "");
  const [celular, setCelular] = useState(datosPrev.celular || "");
  const [texto, setTexto] = useState("");
  const [msgs, setMsgs] = useState([]);
  const [cargado, setCargado] = useState(false);
  const [pend, setPend] = useState(() => leerJ(LS_PEND, []));   // [{id, convId, texto, ts, estado, msgOk}]
  const [err, setErr] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enLinea, setEnLinea] = useState(() => navigator.onLine !== false);
  const [visto, setVisto] = useState(() => Number(localStorage.getItem(LS_VISTO)) || 0);
  const fin = useRef(null);
  const campoRef = useRef(null);
  const ultimaSolicitud = useRef(0);
  const prevN = useRef(-1);
  const pendRef = useRef(pend);
  pendRef.current = pend;
  const msgsRef = useRef(msgs);
  msgsRef.current = msgs;

  const setPendientes = f => setPend(p => { const n = typeof f === "function" ? f(p) : f; guardarJ(LS_PEND, n.filter(x => x.estado !== "ok")); return n; });

  const sesion = async () => {
    await auth.authStateReady();
    if (!auth.currentUser) await signInAnonymously(auth);
    // Con sesión de empleado en este mismo navegador las reglas rechazan el chat de visitante
    if (!auth.currentUser.isAnonymous) throw new Error("sesion-empleado");
    return auth.currentUser;
  };

  useEffect(() => {
    const f = () => setEnLinea(navigator.onLine !== false);
    window.addEventListener("online", f); window.addEventListener("offline", f);
    return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); };
  }, []);

  // Mensajes en tiempo real de la conversación del visitante
  useEffect(() => {
    if (!conv?.id) return;
    let off = () => {};
    let vivo = true;
    setCargado(false);
    sesion().then(() => {
      if (!vivo) return;
      off = onSnapshot(query(collection(db, "mensajes"), where("convId", "==", conv.id)),
        s => { setMsgs(s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.ts - b.ts)); setCargado(true); setErr(e => e === "No se pudo cargar la conversación." ? "" : e); },
        () => setErr("No se pudo cargar la conversación."));
    }).catch(e => setErr(e.message === "sesion-empleado" ? MSG_EMPLEADO : "No se pudo iniciar el chat. Revisa tu conexión."));
    return () => { vivo = false; off(); };
  }, [conv?.id]);

  // Lista final: mensajes del servidor + los pendientes que aún no aparecen
  const todos = useMemo(() => {
    const ids = new Set(msgs.map(m => m.id));
    const extra = pend.filter(p => p.convId === conv?.id && !ids.has(p.id)).map(p => ({ id: p.id, de: "cliente", texto: p.texto, ts: p.ts, _estado: p.estado }));
    return [...msgs, ...extra].sort((a, b) => a.ts - b.ts);
  }, [msgs, pend, conv?.id]);

  // Desplazamiento automático al fondo
  useEffect(() => { if (abierto) fin.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [todos.length, abierto]);

  // No leídos y aviso sonoro cuando llega mensaje del equipo
  const sinLeer = msgs.filter(m => m.de !== "cliente" && m.ts > visto).length;
  useEffect(() => {
    const n = msgs.filter(m => m.de !== "cliente").length;
    if (prevN.current >= 0 && n > prevN.current) sonar();
    if (cargado) prevN.current = n;
  }, [msgs, cargado]);
  useEffect(() => {
    if (!abierto || !msgs.length) return;
    const ult = Math.max(...msgs.map(m => m.ts));
    if (ult > visto) { setVisto(ult); try { localStorage.setItem(LS_VISTO, String(ult)); } catch {} }
  }, [abierto, msgs]);

  // Escribe el mensaje y marca la conversación con respuesta pendiente para el equipo. Se puede repetir sin duplicar.
  const despachar = async p => {
    await sesion();
    if (!p.msgOk) {
      const ya = msgsRef.current.some(m => m.id === p.id);
      if (!ya) await setDoc(doc(db, "mensajes", p.id), { convId: p.convId, de: "cliente", texto: p.texto, ts: p.ts });
      setPendientes(l => l.map(x => x.id === p.id ? { ...x, msgOk: true } : x));
    }
    // esperandoDesde: desde cuándo espera respuesta el cliente (no se reinicia si manda varios seguidos)
    let desde = p.ts;
    try { const sn = await getDoc(doc(db, "conversaciones", p.convId)); const d = sn.exists() ? sn.data() : null; if (d && d.ultimoDe === "cliente" && Number(d.esperandoDesde) > 0) desde = d.esperandoDesde; } catch {}
    await setDoc(doc(db, "conversaciones", p.convId), { ultimoMensaje: p.texto.slice(0, 120), ts: p.ts, sinLeerStaff: true, estado: "abierta", ultimoDe: "cliente", esperandoDesde: desde }, { merge: true });
  };
  const intentar = p => {
    setPendientes(l => l.map(x => x.id === p.id ? { ...x, estado: "enviando" } : x));
    let listo = false;
    const t = setTimeout(() => { if (!listo) setPendientes(l => l.map(x => x.id === p.id && x.estado === "enviando" ? { ...x, estado: "error" } : x)); }, ESPERA_MS);
    despachar(p).then(() => { listo = true; clearTimeout(t); setPendientes(l => l.filter(x => x.id !== p.id)); })
      .catch(e => {
        listo = true; clearTimeout(t);
        // Si el mensaje ya llegó al servidor, solo falló el aviso: no se vuelve a escribir
        setPendientes(l => l.map(x => x.id === p.id ? { ...x, estado: "error" } : x));
        if (e?.message === "sesion-empleado") setErr(MSG_EMPLEADO);
        else setErr(navigator.onLine === false ? "Sin conexión. Tu mensaje se enviará cuando vuelva internet." : "No se pudo enviar. Toca «Reintentar».");
      });
  };

  const enviar = (t, c = conv) => {
    const limpio = String(t).trim().slice(0, 1500);
    if (!limpio || !c) return;
    const p = { id: "m_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), convId: c.id, texto: limpio, ts: Date.now(), estado: "enviando", msgOk: false };
    setErr("");
    setPendientes(l => [...l, p]);
    intentar(p);
  };

  // Al volver la conexión (o al reabrir con mensajes sin enviar) se reintenta lo pendiente
  useEffect(() => {
    if (!enLinea || !conv?.id) return;
    pendRef.current.filter(p => p.convId === conv.id && p.estado === "error").forEach(intentar);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enLinea, conv?.id]);
  useEffect(() => {
    if (!conv?.id) return;
    // Lo que quedó sin enviar en una visita anterior
    pendRef.current.filter(p => p.convId === conv.id && p.estado === "enviando").forEach(intentar);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conv?.id]);

  const [acepto, setAcepto] = useState(false);
  const [ofertas, setOfertas] = useState(false);
  const iniciar = async () => {
    if (!acepto) { setErr("Para iniciar el chat debes autorizar el tratamiento de tus datos."); return null; }
    if (nombre.trim().length < 2) { setErr("Escribe tu nombre."); return null; }
    if (celular.replace(/\D/g, "").length < 7) { setErr("Escribe un celular válido (mínimo 7 dígitos)."); return null; }
    const u = await sesion();
    const id = "c_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const ts = Date.now();
    const datos = {
      clienteUid: u.uid, clienteNombre: nombre.trim().slice(0, 80), clienteContacto: celular.trim().slice(0, 30),
      vendedoraAsignada: "", estado: "abierta", ultimoMensaje: "", ts, sinLeerStaff: false, origen: "web",
    };
    // Si las reglas publicadas aún no admiten la prueba de autorización, el chat se crea igual.
    try { await setDoc(doc(db, "conversaciones", id), { ...datos, autorizaDatos: { version: VERSION_POLITICA, ts, ofertas } }); }
    catch (e) { if (e?.code !== "permission-denied") throw e; await setDoc(doc(db, "conversaciones", id), datos); }
    guardarJ(LS_DATOS, { nombre: nombre.trim(), celular: celular.trim() });
    const c = { id, nombre: nombre.trim(), uid: u.uid };
    guardar(c); setConv(c);
    return c;
  };

  const submitInicio = async e => {
    e.preventDefault(); setErr(""); setEnviando(true);
    try {
      const c = await iniciar();
      if (c) { enviar(solicitud?.texto && solicitud.n !== ultimaSolicitud.current ? solicitud.texto : "Hola, quisiera información.", c); if (solicitud) ultimaSolicitud.current = solicitud.n; }
    } catch (e) {
      console.error(e);
      setErr(e.message === "sesion-empleado" ? MSG_EMPLEADO : navigator.onLine === false ? "Sin conexión a internet. Conéctate e intenta de nuevo." : "No se pudo iniciar el chat. Intenta de nuevo.");
    }
    setEnviando(false);
  };

  // Cotización enviada desde el carrito cuando ya existe la conversación
  useEffect(() => {
    if (!solicitud || !conv?.id || solicitud.n === ultimaSolicitud.current) return;
    ultimaSolicitud.current = solicitud.n;
    enviar(solicitud.texto);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solicitud?.n, conv?.id]);

  const submitMsg = e => {
    e?.preventDefault?.();
    if (!texto.trim()) return;
    enviar(texto); setTexto("");
    campoRef.current?.focus();
  };
  // Enter envía; Shift+Enter hace salto de línea
  const teclas = e => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submitMsg(); } };

  const nuevo = () => { try { localStorage.removeItem(LS); localStorage.removeItem(LS_PEND); } catch {} setConv(null); setMsgs([]); setPend([]); setErr(""); prevN.current = -1; };
  const hayEquipo = msgs.some(m => m.de !== "cliente");
  const filas = conDias(todos);

  return (
    <>
      <style>{ESTILOS_CHAT}</style>
      {!abierto && (
        <button onClick={() => setAbierto(true)} aria-label={sinLeer ? `Abrir chat, ${sinLeer} mensaje(s) nuevo(s)` : "Abrir chat"} style={{ position: "fixed", right: 16, bottom: 16, zIndex: 50, background: color, color: "#fff", border: "none", borderRadius: 999, padding: "0 20px", minHeight: 52, fontSize: 16, fontWeight: 700, boxShadow: "0 8px 24px rgba(0,0,0,.3)", cursor: "pointer" }}>
          💬 Chatea con una asesora
          {sinLeer > 0 && <span style={{ marginLeft: 8, background: "#231f20", color: "#fff", borderRadius: 999, padding: "1px 8px", fontSize: 13 }}>{sinLeer}</span>}
        </button>
      )}
      {abierto && (
        <div className="fxc-ventana" role="dialog" aria-label="Chat con asesoras" style={{ position: "fixed", right: 16, bottom: 16, zIndex: 60, width: "min(380px, calc(100vw - 32px))", height: "min(560px, calc(100vh - 32px))", background: "#fff", borderRadius: 16, boxShadow: "0 16px 48px rgba(0,0,0,.35)", display: "flex", flexDirection: "column", overflow: "hidden", color: "#0f172a" }}>
          <div style={{ background: "#231f20", color: "#fff", padding: "10px 8px 10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div><div style={{ fontWeight: 800 }}>Asesoras Fox</div><div style={{ fontSize: 12, color: enLinea ? "#fca5a5" : "#fde68a" }}>{enLinea ? "Te respondemos en este chat" : "Sin conexión"}</div></div>
            <button className="fxc-btn" onClick={() => setAbierto(false)} style={{ background: "none", color: "#fff", fontSize: 26 }} aria-label="Cerrar chat">×</button>
          </div>
          {!conv ? (
            <form onSubmit={submitInicio} style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10, overflowY: "auto" }}>
              <p style={{ margin: 0, fontSize: 14, color: "#475569" }}>Déjanos tus datos y una asesora te atiende por aquí.</p>
              <input className="fxc-in" value={nombre} onChange={e => setNombre(e.target.value)} placeholder="Tu nombre" maxLength={80} aria-label="Tu nombre" autoComplete="name" />
              <input className="fxc-in" value={celular} onChange={e => setCelular(e.target.value)} placeholder="Celular / WhatsApp" inputMode="tel" maxLength={30} aria-label="Celular" autoComplete="tel" />
              <Consentimiento acepto={acepto} setAcepto={setAcepto} ofertas={ofertas} setOfertas={setOfertas} />
              {err && <div role="alert" style={{ color: "#dc2626", fontSize: 13 }}>{err}</div>}
              <button className="fxc-btn" disabled={enviando} style={{ background: color, color: "#fff" }}>{enviando ? "Conectando…" : "Iniciar chat"}</button>
            </form>
          ) : (
            <>
              <div style={{ flex: 1, overflowY: "auto", padding: 12, background: "#f1f5f9", display: "flex", flexDirection: "column", gap: 8 }}>
                {!cargado && todos.length === 0 && <div style={{ color: "#94a3b8", fontSize: 13, textAlign: "center", marginTop: 20 }}>Cargando…</div>}
                {filas.map(m => m.sep
                  ? <div key={m.k} className="fxc-dia">{m.sep}</div>
                  : (
                    <div key={m.id} className="fxc-msg" style={{ alignSelf: m.de === "cliente" ? "flex-end" : "flex-start", background: m.de === "cliente" ? color : "#fff", color: m.de === "cliente" ? "#fff" : "#0f172a", opacity: m._estado ? .8 : 1 }}>
                      {m.de !== "cliente" && <small style={{ color: "#64748b" }}>{m.de === "agente" ? "Asistente Fox" : (m.vendedoraName || "Asesora")}</small>}
                      {m.tipo === "documento" && m.doc ? <TarjetaDoc d={m.doc} color={color} /> : m.tipo === "producto" && m.prod ? <TarjetaProducto p={m.prod} color={color} /> : <TextoEnlaces texto={m.texto} oscuro={m.de === "cliente"} />}
                      <time>
                        {m._estado === "enviando" ? "Enviando…" : m._estado === "error" ? <>No enviado <button type="button" className="fxc-reint" onClick={() => intentar(pend.find(p => p.id === m.id))}>Reintentar</button></> : <>{soloHora(m.ts)}{m.de === "cliente" ? " ✓" : ""}</>}
                      </time>
                    </div>
                  ))}
                {todos.length > 0 && !hayEquipo && <p style={{ margin: "4px 0", color: "#64748b", fontSize: 13, textAlign: "center" }}>Una asesora te responde en breve. Puedes seguir escribiendo.</p>}
                {todos.length <= 2 && !hayEquipo && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
                    {SUGERENCIAS.map(x => <button key={x} type="button" className="fxc-chip" onClick={() => enviar(x)}>{x}</button>)}
                  </div>
                )}
                <div ref={fin} />
              </div>
              {err && <div role="alert" style={{ color: "#dc2626", fontSize: 12.5, padding: "6px 12px", background: "#fef2f2" }}>{err}</div>}
              <form onSubmit={submitMsg} style={{ display: "flex", gap: 8, padding: 10, borderTop: "1px solid #e2e8f0", alignItems: "flex-end" }}>
                <textarea ref={campoRef} className="fxc-in" rows={1} value={texto} onChange={e => setTexto(e.target.value)} onKeyDown={teclas} placeholder="Escribe tu mensaje…" maxLength={1500} aria-label="Mensaje" style={{ flex: 1, resize: "none", maxHeight: 110 }} />
                <button className="fxc-btn" disabled={!texto.trim()} style={{ background: color, color: "#fff", padding: "0 16px" }}>Enviar</button>
              </form>
              <button onClick={nuevo} style={{ background: "none", border: "none", color: "#94a3b8", fontSize: 12.5, minHeight: 36, cursor: "pointer" }}>Iniciar otra conversación</button>
            </>
          )}
        </div>
      )}
    </>
  );
}

const MSG_EMPLEADO = "Tienes sesión de empleado en este navegador. Para probar el chat abre una ventana de incógnito.";
