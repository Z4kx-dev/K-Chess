import { afterEach, describe, expect, it, vi } from 'vitest'
import { ScreenCaptureController } from './capture'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('ScreenCaptureController', () => {
  it('reports unsupported browsers without requesting capture', async () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: false })
    const controller = new ScreenCaptureController({ onFrame: () => {} })
    await expect(controller.start()).rejects.toThrow('Captura de tela indisponível')
    expect(controller.active).toBe(false)
  })

  it('surfaces permission errors and releases the session', async () => {
    Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true })
    const getDisplayMedia = vi.fn().mockRejectedValue(new Error('Permission denied'))
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getDisplayMedia },
    })
    const onStatus = vi.fn()
    const controller = new ScreenCaptureController({ onFrame: () => {}, onStatus })
    await expect(controller.start()).rejects.toThrow('Permission denied')
    expect(getDisplayMedia).toHaveBeenCalledWith({
      video: { frameRate: { ideal: 120, max: 120 } },
      audio: false,
    })
    expect(controller.active).toBe(false)
    expect(onStatus).toHaveBeenLastCalledWith('error', 'Permission denied')
  })
})
