import { useEffect } from 'react'
import { FiX } from 'react-icons/fi'

export function Modal({ open, onClose, title, children, className = '' }) {
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="modal-root" role="presentation" onClick={onClose}>
      <div
        className={`modal-sheet${className ? ` ${className}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          {title ? <h3 id="modal-title">{title}</h3> : <span />}
          <button
            type="button"
            className="modal-close icon-btn icon-btn-framed"
            onClick={onClose}
            aria-label={'\u0625\u063a\u0644\u0627\u0642'}
          >
            <FiX aria-hidden />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}
