-- 041: relatorio de saude para o painel /admin/saude (somente leitura, so admin).
-- public.admin_health_report(p_stuck_minutes int default 30) -> jsonb
-- Autoriza por public.is_admin() (auth.uid() do JWT). NUNCA por CURRENT_USER.
-- Idempotente. Sem mudar tabelas.
--
-- ROLLBACK (comentado):
--   DROP FUNCTION IF EXISTS public.admin_health_report(int);

BEGIN;

CREATE OR REPLACE FUNCTION public.admin_health_report(p_stuck_minutes int DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_min int := LEAST(GREATEST(COALESCE(p_stuck_minutes, 30), 5), 1440);
  v_res jsonb;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'generated_at', now(),
    'stuck_minutes', v_min,
    -- 1) aguardando pagamento ha mais de X min
    'awaiting_payment_stuck', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
               'id', o.id, 'order_number', o.order_number, 'payment_method', o.payment_method,
               'age_min', floor(extract(epoch FROM now() - o.created_at) / 60)::int)
             ORDER BY o.created_at), '[]'::jsonb)
      FROM public.orders o
      WHERE o.status = 'awaiting_payment'
        AND o.created_at < now() - make_interval(mins => v_min)
        AND o.created_at > now() - interval '7 days'),
    -- 2) pendentes (pagos/aceitos) sem andar ha mais de X min
    'pending_stuck', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
               'id', o.id, 'order_number', o.order_number,
               'age_min', floor(extract(epoch FROM now() - COALESCE((o.metadata->>'paid_at')::timestamptz, o.created_at)) / 60)::int)
             ORDER BY o.created_at), '[]'::jsonb)
      FROM public.orders o
      WHERE o.status = 'pending'
        AND COALESCE(
              CASE WHEN (o.metadata->>'paid_at') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' THEN (o.metadata->>'paid_at')::timestamptz END,
              o.created_at) < now() - make_interval(mins => v_min)
        AND o.created_at > now() - interval '7 days'),
    -- 3) pedidos marcados para revisao
    'needs_review', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
               'id', o.id, 'order_number', o.order_number, 'status', o.status)
             ORDER BY o.created_at DESC), '[]'::jsonb)
      FROM public.orders o
      WHERE lower(COALESCE(o.metadata->>'needs_review', 'false')) IN ('true', 't', '1')
        AND o.created_at > now() - interval '30 days'),
    -- 4) webhook MP provavelmente parado: tem id de pagamento mas continua aguardando ha >10 min
    'webhook_suspect', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
               'id', o.id, 'order_number', o.order_number,
               'age_min', floor(extract(epoch FROM now() - o.created_at) / 60)::int)
             ORDER BY o.created_at), '[]'::jsonb)
      FROM public.orders o
      WHERE o.status = 'awaiting_payment'
        AND o.metadata ? 'mp_payment_id'
        AND o.created_at < now() - interval '10 minutes'
        AND o.created_at > now() - interval '7 days'),
    'last_online_paid_at', (
      SELECT max((o.metadata->>'paid_at')::timestamptz)
      FROM public.orders o
      WHERE (o.metadata->>'paid_at') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
        AND o.created_at > now() - interval '30 days'),
    -- 5) falhas de cartao: 3+ tentativas no mesmo pedido nas ultimas 24h
    'card_failures_24h', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
               'id', o.id, 'order_number', o.order_number, 'status', o.status,
               'attempts', jsonb_array_length(o.metadata->'card_payments'))
             ORDER BY o.created_at DESC), '[]'::jsonb)
      FROM public.orders o
      WHERE jsonb_typeof(o.metadata->'card_payments') = 'array'
        AND jsonb_array_length(o.metadata->'card_payments') >= 3
        AND o.created_at > now() - interval '24 hours'),
    'orders_last_24h', (
      SELECT count(*) FROM public.orders o WHERE o.created_at > now() - interval '24 hours'),
    'store_open', (
      SELECT (s.setting_value->>'isOpen')::boolean
      FROM public.store_settings s WHERE s.setting_key = 'store_status' LIMIT 1)
  ) INTO v_res;

  RETURN v_res;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_health_report(int) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_health_report(int) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_health_report(int) TO authenticated, service_role;

COMMIT;
