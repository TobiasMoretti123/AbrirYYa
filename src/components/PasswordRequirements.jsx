import { requisitosPassword } from '../utils/validaciones'
export default function PasswordRequirements({ password }) {
  return <div className="requisitos-password" aria-live="polite">{requisitosPassword(password).map(([texto, valido]) => <p key={texto} className={valido ? 'requisito-valido' : 'requisito-pendiente'}>{valido ? '✓' : '○'} {texto}</p>)}</div>
}
