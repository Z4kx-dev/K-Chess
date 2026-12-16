export function getEngineIsolationError(): string | null {
  if (typeof window === 'undefined') return 'A engine precisa ser iniciada em um navegador.'
  if (window.crossOriginIsolated) return null
  if (!window.isSecureContext) {
    return 'A engine multithread exige HTTPS ou localhost. Abra a versão segura do Korczak Chess.'
  }
  if (import.meta.env.DEV) {
    return 'O servidor local precisa enviar COOP: same-origin e COEP: credentialless. Reinicie o Vite após atualizar a configuração.'
  }
  if (!('serviceWorker' in navigator)) {
    return 'Este navegador não oferece Service Workers, necessários para ativar o isolamento no GitHub Pages.'
  }
  if (!navigator.serviceWorker.controller) {
    return 'O Service Worker ainda não controla esta página. A preparação automática será tentada ao recarregar o Korczak Chess. Se persistir, limpe os dados do site e abra novamente.'
  }
  return 'O Service Worker controla esta página, mas o navegador não confirmou o isolamento COOP/COEP. Verifique o suporte a SharedArrayBuffer e recarregue.'
}

export function assertEngineIsolation(): void {
  const error = getEngineIsolationError()
  if (error) throw new Error(error)
}
