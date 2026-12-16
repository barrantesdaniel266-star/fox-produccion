// Movimiento único de la web pública (módulo puro, sin depender de App.jsx).
// Respeta «reducir movimiento». La clase de aparición es `rev-on` (nombre propio para no chocar con otras clases).
import { useEffect } from "react";

export const reducido = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// Marca como visibles los elementos `.rv` al entrar en pantalla. Un solo observador por llamada; se re-engancha si aparecen elementos nuevos.
export function useReveal(ref, clave) {
  useEffect(() => {
    const els = Array.from(ref.current?.querySelectorAll(".rv:not(.rev-on)") || []);
    if (!els.length) return;
    if (reducido() || typeof IntersectionObserver === "undefined") { els.forEach(e => e.classList.add("rev-on")); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("rev-on"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    els.forEach(e => io.observe(e));
    return () => io.disconnect();
  }, [ref, clave]);
}
