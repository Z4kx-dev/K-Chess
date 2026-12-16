import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import './styles.css'

const root = ReactDOM.createRoot(document.getElementById('root')!)

function mountApp() {
  root.render(<React.StrictMode><App /></React.StrictMode>)
}

async function prepareEngineIsolation() {
  if (!import.meta.env.PROD || window.crossOriginIsolated) return
  if (!window.isSecureContext || !('serviceWorker' in navigator)) return

  // GitHub Pages cannot configure COOP/COEP response headers. The local
  // COI service worker supplies them, but the app must not expose the
  // engine controls until the worker has had a chance to control the page.
  await new Promise<void>(resolve => {
    const script = document.createElement('script')
    script.src = `${import.meta.env.BASE_URL}coi-serviceworker.min.js`
    script.async = false
    script.onload = () => resolve()
    script.onerror = () => {
      console.error('Korczak Chess: não foi possível carregar o script de isolamento.')
      resolve()
    }
    document.head.appendChild(script)
  })

  // The COI helper reloads the page after its service worker takes control.
  // Wait for that navigation/isolation cycle before mounting interactive UI,
  // preventing a click from starting pthreads during the registration race.
  const deadline = Date.now() + 10000
  while (!window.crossOriginIsolated && Date.now() < deadline) {
    await new Promise(resolve => window.setTimeout(resolve, 100))
  }

  if (!window.crossOriginIsolated) {
    console.warn(
      'Korczak Chess: o isolamento ainda não está disponível. ' +
      'Verifique se o navegador permite Service Workers neste site.',
    )
  }
}

void prepareEngineIsolation().finally(mountApp)
