import React from "react";
import { doc, updateDoc, arrayUnion } from "firebase/firestore";
import { dbCuenta } from "../firebase.js";

// Datos legales y versión de las políticas. Si cambia el texto de /privacidad, sube VERSION_POLITICA
// (y la copia en src/App.jsx): queda registrada con cada autorización.
export const VERSION_POLITICA = "2026-12-22";
export const LEGAL = {
  razon: "TELEFOX S.A.S.",
  marca: "Mallas y Alambres Fox",
  nit: "900.229.496-9",
  direccion: "Calle 12 # 15-87, Bogotá, Colombia",
  telefono: "321 424 0407",
  correo: "mallasyalambresfox@gmail.com", // canal de datos personales y PQR
  sitio: "telefoxsas.com",
};

// Casilla obligatoria de autorización (sin marcar de entrada) y casilla opcional de ofertas.
export function Consentimiento({ acepto, setAcepto, ofertas, setOfertas }) {
  return (
    <div className="acepto">
      <label>
        <input type="checkbox" checked={acepto} onChange={e => setAcepto(e.target.checked)} required />
        <span>Autorizo a {LEGAL.razon} (NIT {LEGAL.nit}) a tratar mis datos personales para atender esta solicitud, según la{" "}
          <a href="/privacidad" target="_blank" rel="noreferrer">Política de tratamiento de datos personales</a>.</span>
      </label>
      <label>
        <input type="checkbox" checked={ofertas} onChange={e => setOfertas(e.target.checked)} />
        <span>Quiero recibir ofertas y novedades por WhatsApp o correo (opcional).</span>
      </label>
    </div>
  );
}

// Prueba de la autorización en el perfil de la cuenta. Va aparte del registro: si las reglas aún no la admiten, no lo bloquea.
export async function registrarConsentimiento(uid, origen, ofertas) {
  const reg = { version: VERSION_POLITICA, ts: Date.now(), origen, ofertas: !!ofertas };
  try { await updateDoc(doc(dbCuenta, "usuariosWeb", uid), { consentimiento: reg, consentimientos: arrayUnion(reg) }); }
  catch (e) { console.warn("No se guardó la autorización", e); }
}
