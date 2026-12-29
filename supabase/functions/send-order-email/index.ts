import {createClient} from 'npm:@supabase/supabase-js@2'
import {prepararPedido,resultadoBrevo,secretoIgual} from './params.mjs'

const json=(data:unknown,status=200)=>Response.json(data,{status})
const limite=5

Deno.serve(async req=>{
  if(req.method!=='POST')return json({error:'Método no permitido'},405)
  const secret=Deno.env.get('ORDER_EMAIL_WEBHOOK_SECRET')??''
  // No se acepta Authorization de usuarios. Solo el proceso de servidor.
  if(!await secretoIgual(req.headers.get('x-order-email-secret'),secret))
    return json({error:'No autorizado'},401)
  const url=Deno.env.get('SUPABASE_URL')
  const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const apiKey=Deno.env.get('BREVO_API_KEY')
  const sender=Deno.env.get('BREVO_SENDER_EMAIL')
  const template=Number(Deno.env.get('BREVO_ORDER_TEMPLATE_ID'))
  if(!url||!service||!apiKey||!sender||!Number.isSafeInteger(template)||template<=0)
    return json({error:'Configuración de correo incompleta'},503)

  const admin=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}})
  let enviados=0,revisar=0,reintentar=0,omitidos=0
  try{
    for(let i=0;i<limite;i++){
      const {data:reservas,error:errReserva}=await admin.rpc('reservar_correo_pedido')
      if(errReserva)throw Error('reserva_fallida')
      const fila=reservas?.[0]
      if(!fila)break

      // Todas las escrituras se condicionan al ID de la reserva.
      async function cerrar(estado:string,motivo:string|null){
        const ahora=new Date()
        const cambio={
          estado,ultimo_error:motivo,lease_id:null,lease_hasta:null,
          ...(estado==='enviado'?{enviado_en:ahora.toISOString()}:{}),
          ...(estado==='pendiente'?{proximo_intento:new Date(ahora.getTime()+5*60000).toISOString()}:{}),
        }
        const {error}=await admin.from('pedido_email_outbox').update(cambio)
          .eq('pedido_id',fila.pedido_id).eq('estado','enviando').eq('lease_id',fila.lease_id)
          .select('pedido_id').single()
        if(error)throw Error('cierre_fallido')
      }

      const {data:pedido,error}=await admin.from('pedidos')
        .select('id,numero_pedido,nombre,email,estado,total,subtotal_productos,costo_envio,metodo_entrega,pedido_detalles(nombre,corte,peso,unidad_presentacion,valor_presentacion,precio,cantidad)')
        .eq('id',fila.pedido_id).single()
      if(error||!pedido){
        await cerrar('revision','pedido_no_disponible');revisar++;continue
      }
      if(String(pedido.estado).trim().toLowerCase()==='cancelado'){
        await cerrar('omitido','pedido_cancelado');omitidos++;continue
      }

      let correo
      try{correo=prepararPedido(pedido)}
      catch{await cerrar('revision','datos_pedido_invalidos');revisar++;continue}

      let respuesta:Response
      try{
        respuesta=await fetch('https://api.brevo.com/v3/smtp/email',{
          method:'POST',
          headers:{'api-key':apiKey,'Content-Type':'application/json','Accept':'application/json'},
          body:JSON.stringify({
            sender:{name:'Abrir Y Ya',email:sender},
            to:[{email:correo.to}],
            templateId:template,
            params:correo.params,
            headers:{idempotencyKey:fila.pedido_id}
          }),
          redirect:'error',
          signal:AbortSignal.timeout(6000)
        })
      }catch{
        // Timeout/red: el proveedor pudo haber aceptado el correo.
        // No volver a enviar sin revisar sus logs.
        await cerrar('revision','resultado_incierto');revisar++;continue
      }
      const resultado=resultadoBrevo(respuesta.status,fila.intentos)
      await cerrar(resultado.estado,resultado.ultimo_error)
      if(resultado.estado==='enviado')enviados++
      else if(resultado.estado==='pendiente')reintentar++
      else revisar++
      // No registrar correo, productos, secretos, ni respuesta cruda del proveedor.
    }
    console.log('Correos de pedidos',{enviados,revisar,reintentar,omitidos})
    return json({enviados,revisar,reintentar,omitidos})
  }catch{
    // Si una reserva no se pudo cerrar, queda bloqueada hasta revisión.
    console.error('Error interno del procesador de correos')
    return json({error:'Error interno procesando la cola'},500)
  }
})
