import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import './sistema.css'

// Sitio público (mallasfox.com o /web en el dominio del sistema): sin login ni sistema interno
const WebPublica = lazy(() => import('./web/WebPublica.jsx'))
const esWeb = /^(www\.)?mallasfox\./i.test(window.location.hostname) || window.location.pathname.startsWith('/web')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>{esWeb ? <Suspense fallback={null}><WebPublica /></Suspense> : <App />}</ErrorBoundary>
  </React.StrictMode>,
)
