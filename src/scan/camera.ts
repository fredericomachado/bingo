import { type Picture, toGrey } from './picture'

export type CameraProblem = 'refused' | 'no-camera' | 'not-offered'

export interface Camera {
  /** Shows the live view in a video element. */
  show: (video: HTMLVideoElement) => void
  /** Takes what the video element shows now. It stays in memory only. */
  takePicture: () => Picture
  /** Turns the camera off. */
  stop: () => void
}

export type CameraOutcome = { ok: true; camera: Camera } | { ok: false; problem: CameraProblem }

function describeError(error: unknown): CameraProblem {
  switch (error instanceof DOMException ? error.name : '') {
    case 'NotAllowedError':
      return 'refused'
    case 'SecurityError':
      return 'not-offered'
    default:
      // Not found, in use by another app, or failed to start.
      return 'no-camera'
  }
}

function drawPicture(video: HTMLVideoElement | null): Picture {
  const size = { width: video?.videoWidth ?? 0, height: video?.videoHeight ?? 0 }
  if (!video || size.width === 0) throw new Error('The camera has not shown a picture yet.')
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser could not make room for the picture.')
  context.drawImage(video, 0, 0)
  return toGrey(context.getImageData(0, 0, size.width, size.height).data, size)
}

/** Asks for the back camera, or for the only one there is. */
export async function openCamera(): Promise<CameraOutcome> {
  // Browsers leave this out on pages that are not served over HTTPS.
  if (!navigator.mediaDevices?.getUserMedia) return { ok: false, problem: 'not-offered' }

  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    })
  } catch (error) {
    console.error('Bingo Cards could not open the camera.', error)
    return { ok: false, problem: describeError(error) }
  }

  let shownIn: HTMLVideoElement | null = null
  return {
    ok: true,
    camera: {
      show: (video) => {
        shownIn = video
        video.srcObject = stream
        // Autoplay normally starts the view first; this covers browsers that hold it back.
        video.play().catch((error) => console.error('The live view did not start.', error))
      },
      takePicture: () => drawPicture(shownIn),
      stop: () => {
        stream.getTracks().forEach((track) => track.stop())
        if (shownIn) shownIn.srcObject = null
        shownIn = null
      },
    },
  }
}
