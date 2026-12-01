-- 040: restringe check_and_update_store_status() (horario da loja).
-- Antes: executavel por authenticated (qualquer cliente logado podia forcar a rodada).
-- Depois: so postgres (dono, usado pelo pg_cron) e service_role.
-- Nenhum codigo do site/app chama esta funcao; so o job pg_cron 'store-auto-status-check'.
-- Idempotente.
--
-- ROLLBACK (comentado):
--   GRANT EXECUTE ON FUNCTION public.check_and_update_store_status() TO authenticated;

BEGIN;

REVOKE ALL ON FUNCTION public.check_and_update_store_status() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_and_update_store_status() FROM anon;
REVOKE ALL ON FUNCTION public.check_and_update_store_status() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_update_store_status() TO service_role;

COMMIT;
