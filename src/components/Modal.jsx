import IndicadorCarga from './IndicadorCarga'
import { useId, useLayoutEffect, useRef } from 'react'

/**
 * Ventana reutilizable: encabezado y acciones siempre visibles.
 * El diálogo nativo bloquea el fondo y mantiene el foco dentro.
 */
export default function Modal({
  titulo, onClose, busy = false, onSubmit, noValidate = false,
  footer, error, size = 'normal', className = '', children, alert = false,
}) {
  const dialog = useRef(null)
  const heading = useRef(null)
  const id = useId()

  useLayoutEffect(() => {
    const el = dialog.current
    const previo = document.activeElement
    const overflow = document.body.style.overflow
    el.showModal()
    document.body.style.overflow = 'hidden'
    heading.current?.focus({ preventScroll: true })
    return () => {
      if (el.open) el.close()
      document.body.style.overflow = overflow
      if (previo instanceof HTMLElement && previo.isConnected) previo.focus({ preventScroll: true })
    }
  }, [])

  const close = () => { if (!busy) onClose() }
  const Layout = onSubmit ? 'form' : 'div'

  return <dialog ref={dialog} className={`app-modal app-modal--${size} ${className}`}
    aria-labelledby={id} role={alert ? 'alertdialog' : 'dialog'}
    onCancel={event => { event.preventDefault(); close() }}>
    <Layout className="app-modal-layout" {...(onSubmit ? { onSubmit, noValidate } : {})}>
      <header className="app-modal-header">
        <h2 id={id} ref={heading} tabIndex={-1}>{titulo}</h2>
        <button type="button" className="app-modal-close" aria-label="Cerrar ventana" title="Cerrar (Esc)" onClick={close} disabled={busy}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </header>
      <div className="app-modal-body" aria-busy={busy}>{children}</div>
      {(footer || error) && <footer className="app-modal-footer">
        {error && <p className="app-modal-error" role="alert">{error}</p>}
        {footer && <div className="app-modal-actions">{footer}</div>}
      </footer>}
    </Layout>
  </dialog>
}

export function AccionesModal({ onClose, busy, texto = 'Guardar cambios', textoBusy = 'Guardando…', peligro = false, onConfirm, disabled = false, cancelar = 'Cancelar' }) {
  return <>
    <button type="button" className="modal-btn-secundario" disabled={busy} onClick={onClose}>{cancelar}</button>
    <button type={onConfirm ? 'button' : 'submit'} className={peligro ? 'modal-btn-peligro' : 'modal-btn-primario'} disabled={busy || disabled} onClick={onConfirm}>{busy ? <IndicadorCarga compacto texto={textoBusy} /> : texto}</button>
  </>
}
