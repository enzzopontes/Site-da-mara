-- 039_tracking_policy_and_card_hour_by_attempt.sql
-- Data: 01/12/2026.
--
-- 1) delivery_tracking: o cliente so le a linha 'live' se UM DOS SEUS pedidos em rota estiver em
--    active_order_ids (antes: qualquer cliente com qualquer pedido out_for_delivery lia a linha toda,
--    incluindo os ids de pedidos de outros clientes). O app admin grava active_order_ids com os ids
--    dos pedidos out_for_delivery (utils/maraTrackingEngine.js:297), entao a condicao casa com o fluxo.
--    Limitacao conhecida: clientes da MESMA corrida ainda veem os ids dos pedidos da corrida.
-- 2) reserve_card_payment_attempt: o limite de 10 tentativas/hora passa a contar pelo horario da
--    tentativa (reserved_at), em pedidos dos ultimos 7 dias, e nao pela data de criacao do pedido.
--
-- ROLLBACK:
--   1) DROP POLICY delivery_tracking_select_authorized ON public.delivery_tracking;
--      CREATE POLICY delivery_tracking_select_authorized ON public.delivery_tracking FOR SELECT TO authenticated
--        USING (is_admin() OR (auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM orders o
--          WHERE o.user_id = auth.uid() AND o.status = 'out_for_delivery')));
--   2) reaplicar reserve_card_payment_attempt da scripts/038.

BEGIN;

DROP POLICY IF EXISTS delivery_tracking_select_authorized ON public.delivery_tracking;
CREATE POLICY delivery_tracking_select_authorized ON public.delivery_tracking
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (
      auth.uid() IS NOT NULL
      AND EXISTS (
        SELECT 1
          FROM public.orders o
         WHERE o.user_id = auth.uid()
           AND o.status = 'out_for_delivery'
           AND o.id::text = ANY (COALESCE(delivery_tracking.active_order_ids, ARRAY[]::text[]))
      )
    )
  );

CREATE OR REPLACE FUNCTION public.reserve_card_payment_attempt(p_order_id uuid, p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
  v_order record;
  v_payments jsonb;
  v_count int;
  v_attempt int;
  v_entry jsonb;
  v_hour_attempts int;
BEGIN
  SELECT id, user_id, status, payment_method, total_amount, metadata
    INTO v_order
    FROM public.orders
   WHERE id = p_order_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'order_not_found', 'http_status', 404);
  END IF;

  IF v_order.user_id IS DISTINCT FROM p_user_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'forbidden', 'http_status', 403);
  END IF;

  IF v_order.status <> 'awaiting_payment' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'order_status_not_payable', 'http_status', 409);
  END IF;

  IF v_order.payment_method <> 'cartao' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'payment_method_mismatch', 'http_status', 400);
  END IF;

  v_payments := CASE
    WHEN jsonb_typeof(v_order.metadata->'card_payments') = 'array' THEN v_order.metadata->'card_payments'
    ELSE '[]'::jsonb
  END;
  v_count := jsonb_array_length(v_payments);

  IF v_count >= 5 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Limite de tentativas de cartão excedido (máx 5)', 'http_status', 429);
  END IF;

  -- 039: tentativas do usuario na ultima hora, pelo horario da tentativa (reserved_at)
  SELECT count(*)::int
    INTO v_hour_attempts
    FROM public.orders o
   CROSS JOIN LATERAL jsonb_array_elements(
          CASE WHEN jsonb_typeof(o.metadata->'card_payments') = 'array'
               THEN o.metadata->'card_payments' ELSE '[]'::jsonb END) AS e
   WHERE o.user_id = p_user_id
     AND o.created_at > now() - interval '7 days'
     AND jsonb_typeof(e) = 'object'
     AND (e->>'reserved_at') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}'
     AND (e->>'reserved_at')::timestamptz > now() - interval '1 hour';

  IF v_hour_attempts >= 10 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Limite de tentativas de cartão excedido. Tente novamente mais tarde.', 'http_status', 429);
  END IF;

  v_attempt := v_count + 1;
  v_entry := jsonb_build_object(
    'attempt_number', v_attempt,
    'payment_id', NULL,
    'status', 'reserved',
    'status_detail', 'in_flight',
    'reserved_at', now()
  );

  UPDATE public.orders
     SET metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('card_payments', v_payments || jsonb_build_array(v_entry)),
         updated_at = now()
   WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'ok', true,
    'attempt_number', v_attempt,
    'total_amount', v_order.total_amount,
    'card_type', v_order.metadata->>'card_type'
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.reserve_card_payment_attempt(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_card_payment_attempt(uuid, uuid) TO service_role;

COMMIT;
