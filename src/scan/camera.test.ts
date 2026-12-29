import { afterEach, describe, expect, it, vi } from 'vitest'
import { openCamera } from './camera'

/** Replaces the browser's camera, which jsdom does not have. */
function offerCamera(getUserMedia: (request: MediaStreamConstraints) => Promise<unknown>) {
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('openCamera', () => {
  it('FR6.2 NFR5 asks for the back camera without sound, and turns every track off', async () => {
    const tracks = [{ stop: vi.fn() }, { stop: vi.fn() }]
    const getUserMedia = vi.fn(async (_: MediaStreamConstraints) => ({ getTracks: () => tracks }))
    offerCamera(getUserMedia)
    const outcome = await openCamera()
    if (!outcome.ok) throw new Error(outcome.problem)
    expect(getUserMedia.mock.calls[0][0]).toMatchObject({
      audio: false,
      video: { facingMode: { ideal: 'environment' } },
    })
    expect(() => outcome.camera.takePicture()).toThrow('has not shown a picture yet')
    outcome.camera.stop()
    tracks.forEach((track) => expect(track.stop).toHaveBeenCalledOnce())
  })

  it.each([
    ['NotAllowedError', 'refused'],
    ['NotFoundError', 'no-camera'],
    ['NotReadableError', 'no-camera'],
    ['SecurityError', 'not-offered'],
  ])('FR8.1 reports %s as %s', async (name, problem) => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    offerCamera(() => Promise.reject(new DOMException('', name)))
    expect(await openCamera()).toEqual({ ok: false, problem })
  })

  it('FR8.1 reports a page without camera access, such as one without HTTPS', async () => {
    vi.stubGlobal('navigator', {})
    expect(await openCamera()).toEqual({ ok: false, problem: 'not-offered' })
  })
})
