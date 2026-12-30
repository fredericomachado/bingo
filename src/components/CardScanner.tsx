import { useEffect, useRef, useState } from 'react'
import { SQUARE_COUNT } from '../domain/card'
import { useLanguage } from '../i18n/LanguageProvider'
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

/** Gives the problem that ended the attempt, or `null` while it goes on. */
function findProblem(phase: Phase): Problem | null {
  return phase === 'starting' || phase === 'live' || phase === 'reading' ? null : phase
}

const SQUARES = Array.from({ length: SQUARE_COUNT }, (_, square) => square)

export function CardScanner({ onRead, onCancel }: CardScannerProps) {
  const { t } = useLanguage()
  const [attempt, setAttempt] = useState(0)
  const [phase, setPhase] = useState<Phase>('starting')
  const titleRef = useRef<HTMLHeadingElement>(null)
  const viewRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const cameraRef = useRef<Camera | null>(null)
  const readerRef = useRef<CardReader | null>(null)

  const problem = findProblem(phase)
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
        {t.cardScanner.title}
      </h2>
      {isViewOpen && (
        <>
          <p className="hint">{t.cardScanner.hint}</p>
          <div ref={viewRef} className="scan-view">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              aria-label={t.cardScanner.liveView}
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
        {(phase === 'starting' || phase === 'reading') && <p>{t.cardScanner[phase]}</p>}
      </div>
      <div role="alert" data-testid="card-scanner-problem">
        {problem && <p className="message error">{t.cardScanner.problems[problem]}</p>}
      </div>
      <div className="button-row">
        <button type="button" onClick={onCancel} data-testid="card-scanner-cancel-button">
          {problem ? t.cardScanner.typeNumbers : t.cancel}
        </button>
        {isViewOpen && (
          <button
            type="button"
            className="primary"
            onClick={handleTake}
            disabled={phase !== 'live'}
            data-testid="card-scanner-take-button"
          >
            {t.cardScanner.takePicture}
          </button>
        )}
        {problem && (
          <button
            type="button"
            className="primary"
            onClick={handleRetry}
            data-testid="card-scanner-retry-button"
          >
            {t.cardScanner.tryAgain}
          </button>
        )}
      </div>
    </section>
  )
}
