import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import './styles.css'

const root = ReactDOM.createRoot(document.getElementById('root')!)

function mountApp() {
  root.render(<React.StrictMode><App /></React.StrictMode>)
}

const ISOLATION_RELOAD_KEY = 'korczak-chess-coi-reload-attempted'

async function prepareEngineIsolation(): Promise<boolean> {
  if (!import.meta.env.PROD) return false
  if (window.crossOriginIsolated) {
    // Keep the worker in credentialless mode so third-party chess piece
    // images and other no-cors resources remain embeddable under COEP.
    navigator.serviceWorker?.controller?.postMessage({ type: 'coepCredentialless', value: true })
    sessionStorage.removeItem(ISOLATION_RELOAD_KEY)
    return false
  }
  if (!window.isSecureContext || !('serviceWorker' in navigator)) return false

  try {
    // Register the worker explicitly with the GitHub Pages project scope.
    // The worker adds COOP/COEP headers to navigations and asset responses.
    const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin)
    const workerUrl = new URL('coi-serviceworker.min.js', baseUrl)
    await navigator.serviceWorker.register(workerUrl, { scope: baseUrl.pathname })

    // "ready" means an active worker exists. The current document was
    // delivered before it controlled the page, so reload exactly once.
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<undefined>(resolve => window.setTimeout(() => resolve(undefined), 15000)),
    ])

    if (!registration?.active) return false
    if (window.crossOriginIsolated) {
      sessionStorage.removeItem(ISOLATION_RELOAD_KEY)
      return false
    }

    if (sessionStorage.getItem(ISOLATION_RELOAD_KEY) !== '1') {
      sessionStorage.setItem(ISOLATION_RELOAD_KEY, '1')
      window.location.reload()
      return true
    }

    // The one controlled reload did not establish isolation. Do not loop.
    sessionStorage.removeItem(ISOLATION_RELOAD_KEY)
    console.error('Korczak Chess: o Service Worker está ativo, mas COOP/COEP não habilitou o isolamento.')
    return false
  } catch (error) {
    console.error('Korczak Chess: falha ao preparar o Service Worker de isolamento.', error)
    return false
  }
}

void prepareEngineIsolation()
  .then(reloading => { if (!reloading) mountApp() })
  .catch(error => {
    console.error('Korczak Chess: preparação de isolamento falhou.', error)
    mountApp()
  })
