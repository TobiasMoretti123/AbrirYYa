-- Ejecutar DESPUÉS de desplegar send-order-email y guardar los secretos
-- en Edge Functions y Vault. No ejecutar si todavía no se quiere enviar.
-- Requiere extensiones pg_cron y pg_net habilitadas en Supabase.
-- Vault: order_email_project_url = https://<proyecto>.supabase.co
-- Vault: order_email_webhook_secret = mismo valor que ORDER_EMAIL_WEBHOOK_SECRET.
-- No pegar los valores secretos en esta consulta.

do $$
begin
  if not exists (select 1 from vault.decrypted_secrets
       where name='order_email_project_url' and decrypted_secret like 'https://%.supabase.co')
     or not exists (select 1 from vault.decrypted_secrets
       where name='order_email_webhook_secret' and length(decrypted_secret)>=32) then
    raise exception 'Faltan los dos secretos de Vault';
  end if;
end $$;

select cron.schedule(
  'abriryya-correos-pedidos',
  '* * * * *',
  $cron$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets
             where name='order_email_project_url') || '/functions/v1/send-order-email',
    headers := jsonb_build_object(
      'Content-Type','application/json',
      'x-order-email-secret',(select decrypted_secret from vault.decrypted_secrets
                             where name='order_email_webhook_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 50000
  )
  where exists(select 1 from public.pedido_email_outbox
    where (estado='pendiente' and proximo_intento<=now())
       or (estado='enviando' and lease_hasta<=now()));
  $cron$
);

-- Para pausar sin eliminar pedidos/cola:
-- select cron.unschedule('abriryya-correos-pedidos');
