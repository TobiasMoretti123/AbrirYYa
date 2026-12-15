import { supabase } from './supabase'
export async function crearPedido(items, solicitud, cotizacion) {
 const {data,error}=await supabase.rpc('crear_pedido',{p_items:items.map(({id,cantidad,precio})=>({id,cantidad,precio})),p_solicitud:solicitud,p_cotizacion:cotizacion})
 if(error) throw error
 return data
}
export async function cargarPedidos(){
 const {data,error}=await supabase.from('pedidos').select('*, pedido_detalles(*)').eq('oculto_admin',false).order('creado_en',{ascending:false})
 if(error) throw error
 return data
}
export async function cambiarEstadoPedido(id, anterior, estado, motivo=null){
 const {error}=await supabase.rpc('cambiar_estado_pedido',{p_id:id,p_anterior:anterior,p_estado:estado,p_motivo:motivo})
 if(error) throw error
}
export async function cargarMisPedidos(id){
 const {data,error}=await supabase.from('pedidos').select('*, pedido_detalles(*)').eq('cliente_id',id).eq('oculto_cliente',false).order('creado_en',{ascending:false})
 if(error) throw error
 return data
}

export async function ocultarPedidoCancelado(id){
 const {error}=await supabase.rpc('ocultar_pedido_cancelado',{p_id:id})
 if(error) throw error
}

export async function guardarResena(id, estrellas, comentario){
 const {error}=await supabase.rpc('guardar_resena_pedido',{p_id:id,p_estrellas:estrellas,p_comentario:comentario})
 if(error) throw error
}
