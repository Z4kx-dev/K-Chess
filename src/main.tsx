import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import './styles.css'

// GitHub Pages cannot set COOP/COEP response headers itself. This local
// service worker adds them so the threaded Stockfish WASM build can use SAB.
if (import.meta.env.PROD && !window.crossOriginIsolated && window.isSecureContext && 'serviceWorker' in navigator) {
  const script = document.createElement('script')
  script.src = `${import.meta.env.BASE_URL}coi-serviceworker.min.js`
  script.async = true
  document.head.appendChild(script)
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
)
