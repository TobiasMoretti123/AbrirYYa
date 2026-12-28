import PasswordField from './PasswordField'
import PasswordRequirements from './PasswordRequirements'

export default function CamposPasswordNueva({password,confirmar,onPassword,onConfirmar,busy,prefijo}) {
  return <>
    <label htmlFor={prefijo+'-nueva'}>Nueva contraseña</label>
    <PasswordField id={prefijo+'-nueva'} value={password} onChange={onPassword} required disabled={busy}/>
    <PasswordRequirements password={password}/>
    <label htmlFor={prefijo+'-confirmar'}>Confirmar nueva contraseña</label>
    <PasswordField id={prefijo+'-confirmar'} value={confirmar} onChange={onConfirmar} required disabled={busy}/>
    {confirmar&&<small className={password===confirmar?'requisito-valido':'requisito-error'}>{password===confirmar?'✓ Las contraseñas coinciden':'Las contraseñas no coinciden'}</small>}
  </>
}
