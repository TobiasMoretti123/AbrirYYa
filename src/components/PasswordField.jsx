import { useState } from 'react'
export default function PasswordField({ id, value, onChange, required = false, autoComplete = 'new-password', placeholder = '', disabled = false }) {
  const [visible, setVisible] = useState(false)
  return <div className="password-container">
    <input id={id} type={visible ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} required={required} autoComplete={autoComplete} placeholder={placeholder} minLength={required && autoComplete !== 'current-password' ? 8 : undefined} disabled={disabled} />
    <button type="button" className="toggle-password" disabled={disabled} onClick={() => setVisible(v => !v)} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={visible}>
      {visible ? <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.9 10.9 0 0 1 12 5c5 0 9 4 10 7a12 12 0 0 1-3.1 4.4M6.2 6.2C4.2 7.6 2.8 9.7 2 12c1 3 5 7 10 7 1.6 0 3.1-.4 4.4-1.1M10 10a3 3 0 0 0 4 4" /></svg> : <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>}
    </button>
  </div>
}
