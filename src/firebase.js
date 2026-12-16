import { initializeApp } from "firebase/app";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache } from "firebase/firestore";
import { getAuth, initializeAuth, browserSessionPersistence, browserPopupRedirectResolver, GoogleAuthProvider, OAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
// Caché en el navegador: al recargar, las listas (inventario, clientes, remisiones…) se reanudan y solo se cobran los
// cambios, no todos los documentos otra vez. Si el navegador no permite guardar (modo privado), se usa memoria.
const crearDb = () => {
  try { return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }), experimentalAutoDetectLongPolling: true }); }
  catch { return initializeFirestore(app, { localCache: memoryLocalCache(), experimentalAutoDetectLongPolling: true }); }
};
export const db = crearDb();
// Sistema interno: la sesión vive solo mientras el navegador está abierto (al cerrarlo y volver hay que iniciar sesión otra vez).
// La web pública conserva su sesión (visitante del chat / cliente con cuenta) para no perder su conversación.
const esWebPublica = /^(www\.)?mallasfox\./i.test(window.location.hostname) || window.location.pathname.startsWith("/web");
export const auth = esWebPublica ? getAuth(app) : initializeAuth(app, { persistence: browserSessionPersistence, popupRedirectResolver: browserPopupRedirectResolver });
export const googleProvider = new GoogleAuthProvider();

// Microsoft 365 (Entra ID). VITE_MS_TENANT_ID es opcional: con el ID del tenant de
// Telefox solo entran cuentas de esa organización; sin él, "organizations".
export const microsoftProvider = new OAuthProvider("microsoft.com");
microsoftProvider.setCustomParameters({
  tenant: import.meta.env.VITE_MS_TENANT_ID || "organizations",
  prompt: "select_account",
});

// Mensaje claro para errores de Firebase (en vez de "Quota exceeded." o "Missing or insufficient permissions.")
export function mensajeError(e, porDefecto = "No se pudo guardar") {
  const c = e?.code || "";
  if (c === "resource-exhausted" || /quota/i.test(e?.message || "")) return "Firebase llegó al límite gratuito del día (plan Spark) y no deja guardar. Se reinicia a las 3 a. m. hora de Colombia; para que no vuelva a pasar, gerencia debe activar el plan Blaze en la consola de Firebase.";
  if (c === "permission-denied") return "Tu usuario no tiene permiso para esta acción. Si debería tenerlo, pide a gerencia que revise tu rol en Usuarios.";
  if (c === "unavailable" || c === "deadline-exceeded") return "Sin conexión con el servidor. Revisa internet e intenta de nuevo.";
  if (c === "aborted") return "Otra persona estaba guardando lo mismo al mismo tiempo. Intenta de nuevo.";
  return e?.message || porDefecto;
}

// Cuenta de CLIENTE de la web pública (correo y contraseña). Vive en una app de Firebase aparte
// ("cuenta") con su propia sesión: así nunca se mezcla con la sesión SSO del personal ni con la
// sesión anónima del chat, y una cuenta de cliente no puede abrir el sistema interno.
const appCuenta = initializeApp(firebaseConfig, "cuenta");
export const authCuenta = getAuth(appCuenta);
export const dbCuenta = getFirestore(appCuenta);
