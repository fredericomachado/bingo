import { useEffect, useRef } from 'react'
import type { QuestionText } from '../i18n/describe'
import { useLanguage } from '../i18n/LanguageProvider'

export interface ConfirmDialogProps extends QuestionText {
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  const { title, message, confirmLabel, onConfirm, onCancel } = props
  const { t } = useLanguage()
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previous = document.activeElement
    cancelRef.current?.focus()
    return () => {
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [])

  return (
    <div className="dialog-backdrop">
      <div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
        data-testid="confirm-dialog"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onCancel()
        }}
      >
        <h2 id="confirm-dialog-title">{title}</h2>
        <p id="confirm-dialog-message">{message}</p>
        <div className="button-row">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            data-testid="confirm-dialog-cancel-button"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            className="primary"
            onClick={onConfirm}
            data-testid="confirm-dialog-confirm-button"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
