import React from "react";

// Si una pantalla falla, muestra un aviso con salida en vez de dejar la página en blanco.
export default class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error("Error de pantalla:", error, info?.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 14, padding: 20, margin: "20px 0", color: "#7f1d1d" }}>
        <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 6 }}>⚠ Esta pantalla tuvo un error</div>
        <div style={{ fontSize: 14, marginBottom: 12 }}>Tus datos no se perdieron. Intenta de nuevo; si se repite, avisa a soporte con este mensaje:<br /><code style={{ fontSize: 12.5 }}>{String(this.state.error?.message || this.state.error)}</code></div>
        <button onClick={() => this.setState({ error: null })} style={{ background: "#E13E30", border: "none", borderRadius: 10, padding: "9px 16px", fontWeight: 800, cursor: "pointer", marginRight: 8 }}>Reintentar</button>
        <button onClick={() => window.location.reload()} style={{ background: "#fff", border: "1.5px solid #d9d4d4", borderRadius: 10, padding: "9px 16px", fontWeight: 600, cursor: "pointer" }}>Recargar página</button>
      </div>
    );
  }
}
