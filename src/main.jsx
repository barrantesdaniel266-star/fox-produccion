import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'
import './sistema.css'
import { esWebPublica as esWeb } from './ruta.js'

// Raíz del dominio = sitio público (sin login ni sistema interno). El sistema está en /sistema.
const WebPublica = lazy(() => import('./web/WebPublica.jsx'))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>{esWeb ? <Suspense fallback={null}><WebPublica /></Suspense> : <App />}</ErrorBoundary>
  </React.StrictMode>,
)
