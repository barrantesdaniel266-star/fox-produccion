import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import './sistema.css'
import { esWebPublica as esWeb } from './ruta.js'

// Raíz del dominio = sitio público (sin login ni sistema interno). El sistema está en /sistema.
const WebPublica = lazy(() => import('./web/WebPublica.jsx'))
const Legal = lazy(() => import('./web/Legal.jsx'))
const ruta = window.location.pathname.replace(/\/+$/, '')
const legal = ruta.endsWith('/privacidad') ? 'privacidad' : ruta.endsWith('/terminos') ? 'terminos' : null

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>{esWeb ? <Suspense fallback={null}>{legal ? <Legal cual={legal} /> : <WebPublica />}</Suspense> : <App />}</ErrorBoundary>
  </React.StrictMode>,
)
