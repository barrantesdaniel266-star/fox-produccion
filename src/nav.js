// Botón «Atrás» del navegador como en una app: cierra la ventana abierta, luego vuelve a la pestaña anterior,
// y nunca saca al usuario del sistema.
import { useEffect, useRef } from "react";

const pila = [];          // ventanas (modales) abiertas, la última es la de encima
export const hayVentanaAbierta = () => pila.length > 0;

// Cada ventana abierta agrega una entrada al historial; «Atrás» la cierra.
export function useAtrasCierra(onClose) {
  const cb = useRef(onClose); cb.current = onClose;
  useEffect(() => {
    const id = {}; const st = { ventana: true };
    pila.push(id); history.pushState(st, "");
    let porAtras = false;
    const pop = () => { if (pila[pila.length - 1] === id) { porAtras = true; cb.current(); } };
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener("popstate", pop);
      const i = pila.indexOf(id); if (i >= 0) pila.splice(i, 1);
      if (!porAtras && history.state === st) history.back();   // se cerró con la X: se quita su entrada
    };
  }, []);
}

// Pestañas con historial: #/ventas. «Atrás» vuelve a la pestaña anterior; en la primera se queda en la app.
export function enlazarTabs(getTab, setTab, valida) {
  const onPop = ev => {
    if (hayVentanaAbierta()) return;
    if (ev.state?.base) { history.pushState({ tab: getTab() }, "", "#/" + getTab()); return; }   // tope: no salir de la app
    const t = location.hash.replace(/^#\//, "");
    if (valida.includes(t)) setTab(t);
  };
  const t0 = getTab();
  history.replaceState({ base: true }, "", location.pathname + location.search);
  history.pushState({ tab: t0 }, "", "#/" + t0);
  window.addEventListener("popstate", onPop);
  return () => window.removeEventListener("popstate", onPop);
}
export const irATab = (id, actual, setTab) => { if (id === actual) return; history.pushState({ tab: id }, "", "#/" + id); setTab(id); };
