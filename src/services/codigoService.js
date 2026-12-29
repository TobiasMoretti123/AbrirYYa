import {supabase} from './supabase'
import {crearServicioCodigo} from '../utils/codigoAuth'
export const {verificarCodigo, reenviarConfirmacion} = crearServicioCodigo(supabase.auth)
