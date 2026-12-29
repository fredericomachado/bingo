import { useEffect, useRef, useState } from 'react'
import { SQUARE_COUNT } from '../domain/card'
import { type Camera, type CameraProblem, openCamera } from '../scan/camera'
import { frameInPicture, splitSquares } from '../scan/picture'
import { type CardReader, openReader } from '../scan/reader'
import { buildScanResult } from '../scan/result'

export interface CardScannerProps {
  /** Receives the text of the 25 squares, and the squares to check. */
  onRead: (entries: string[], unsure: ReadonlySet<number>) => void
  /** Goes back to typing, with nothing changed. */
  onCancel: () => void
}

type Problem = CameraProblem | 'load-failed' | 'read-failed' | 'nothing-read'
type Phase = 'starting' | 'live' | 'reading' | Problem

const PROBLEMS: Record<Problem, string> = {
  refused:
    'The camera is not allowed. Allow it for this site in your browser settings, then try again.',
  'no-camera': 'No camera was found, or another app is using it.',
  'not-offered':
    'This browser does not offer a camera here. Open the app at its https:// address, in an up-to-date browser.',
  'load-failed':
    'The software that reads the numbers could not be downloaded. Check your internet connection, then try again.',
  'read-failed': 'Something went wrong while reading the numbers.',
  'nothing-read':
    'No number could be read. Fit the 25 squares into the frame, in good light, and hold the phone still.',
}

const PROGRESS: Partial<Record<Phase, string>> = {
  starting: 'Starting the camera…',
  reading:
    'Reading the numbers… The first time takes longer, because the reading software is downloaded.',
}

const SQUARES = Array.from({ length: SQUARE_COUNT }, (_, square) => square)

export function CardScanner({ onRead, onCancel }: CardScannerProps) {
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<Phase>('starting')
  const titleRef = useRef<HTMLHeadingElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const cameraRef = useRef<Camera | null>(null)
  const readerRef = useRef<CardReader | null>(null)

  const problem = phase in PROBLEMS ? PROBLEMS[phase as Problem] : null
  const isViewOpen = phase === 'starting' || phase === 'live'

  // The button that was tapped is gone when the screen changes, so start from its title.
  useEffect(() => titleRef.current?.focus(), [isViewOpen, problem])

  // Every attempt has its own camera and reader; both stop when it is over.
  useEffect(() => {
    let isOver = false
    openCamera().then((outcome) => {
      if (isOver) {
        // Permission can arrive after the person has left.
        if (outcome.ok) outcome.camera.stop()
        return
      }
      if (!outcome.ok) return setPhase(outcome.problem)
      cameraRef.current = outcome.camera
      if (videoRef.current) outcome.camera.show(videoRef.current)
      // Downloads the reading software while the person lines up the card.
      readerRef.current = openReader()
    })
    return () => {
      isOver = true
      cameraRef.current?.stop()
      cameraRef.current = null
      readerRef.current?.close()
      readerRef.current = null
    }
  }, [attempt])

  function cutSquares(camera: Camera, view: HTMLElement, frame: HTMLElement) {
    const picture = camera.takePicture()
    const viewBox = view.getBoundingClientRect()
    const { left, top, width, height } = frame.getBoundingClientRect()
    const frameBox = { left: left - viewBox.left, top: top - viewBox.top, width, height }
    return splitSquares(picture, frameInPicture(viewBox, frameBox, picture))
  }

  async function readCard(
    reader: CardReader,
    squares: ReturnType<typeof splitSquares>,
  ): Promise<void> {
    const outcome = await reader.read(squares)
    // The person may have cancelled in the meantime.
    if (readerRef.current !== reader) return
    if (!outcome.ok) return setPhase(outcome.reason)
    const result = buildScanResult(outcome.readings)
    if (result.ok) onRead(result.entries, result.unsure)
    else setPhase('nothing-read')
  }

  function handleTake() {
    const camera = cameraRef.current
    const reader = readerRef.current
    if (!camera || !reader || !viewRef.current || !frameRef.current) return
    try {
      const squares = cutSquares(camera, viewRef.current, frameRef.current)
      setPhase('reading')
      void readCard(reader, squares)
    } catch (error) {
      console.error('Bingo Cards could not take the picture.', error)
      setPhase('read-failed')
    } finally {
      camera.stop()
    }
  }

  function handleRetry() {
    setPhase('starting')
    setAttempt((current) => current + 1)
  }

  return (
    <section className="panel" aria-labelledby="card-scanner-title" data-testid="card-scanner">
      <h2 ref={titleRef} tabIndex={-1} id="card-scanner-title">
        Scan card
      </h2>
      {isViewOpen && (
        <>
          <p className="hint">
            Fit only the 25 squares into the frame, without the letters above them.
          </p>
          <div ref={viewRef} className="scan-view">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              aria-label="Live view of the camera"
              onLoadedData={() => setPhase('live')}
              data-testid="card-scanner-video"
            />
            <div ref={frameRef} className="scan-frame" aria-hidden="true">
              {SQUARES.map((square) => (
                <span key={square} />
              ))}
            </div>
          </div>
        </>
      )}
      <div role="status" data-testid="card-scanner-progress">
        {PROGRESS[phase] && <p>{PROGRESS[phase]}</p>}
      </div>
      <div role="alert" data-testid="card-scanner-problem">
        {problem && <p className="message error">{problem}</p>}
      </div>
      <div className="button-row">
        <button type="button" onClick={onCancel} data-testid="card-scanner-cancel-button">
          {problem ? 'Type the numbers' : 'Cancel'}
        </button>
        {isViewOpen && (
          <button
            type="button"
            className="primary"
            onClick={handleTake}
            disabled={phase !== 'live'}
            data-testid="card-scanner-take-button"
          >
            Take picture
          </button>
        )}
        {problem && (
          <button
            type="button"
            className="primary"
            onClick={handleRetry}
            data-testid="card-scanner-retry-button"
          >
            Try again
          </button>
        )}
      </div>
    </section>
  )
}
