-- El REVOKE de 20260903000000 no bastaba: el EXECUTE venía de PUBLIC (=X/postgres),
-- así que anon y authenticated lo seguían heredando. Aplicado el 03-12-2026.
-- Los triggers siguen funcionando: Postgres no comprueba EXECUTE al dispararlos.
revoke execute on function public.handle_new_user()             from public;
revoke execute on function public.notify_new_alert()            from public;
revoke execute on function public.enforce_zone_creation_limit() from public;
