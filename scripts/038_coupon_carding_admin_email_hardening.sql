-- 038_coupon_carding_admin_email_hardening.sql
-- Data: 01/12/2026. NAO APLICADA ate o dono confirmar.
--
-- Estado real do banco lido antes (Batatop-bancodados), por SELECT de leitura:
--   * create_order (limite por usuario do cupom conta so user_coupon_uses; pedido online so
--     grava o uso em confirm_coupon_use, depois do pagamento) -> S-17.
--   * reserve_card_payment_attempt (limite de 5 tentativas por pedido; nenhum limite por usuario).
--   * delete_order_admin e handle_new_user autorizam por e-mail de dono literal.
--   * admin_add_admin / admin_remove_admin / admin_list_admins: e-mail de dono literal DE PROPOSITO
--     (so os donos gerenciam admins). NAO alterado aqui. O vetor de forjar profiles.email foi
--     fechado na 037 (trigger restaura o e-mail).
--
-- Mudancas:
--   A1 create_order: o limite max_uses_per_user passa a contar tambem pedidos awaiting_payment do
--      usuario com o mesmo cupom (sem linha em user_coupon_uses). Aplicado por troca EXATA de uma
--      linha do corpo vigente (abortando se a linha nao for encontrada), para nao reescrever as
--      ~330 linhas da funcao.
--   A2 reserve_card_payment_attempt: limite de 10 tentativas de cartao por usuario por hora
--      (somando card_payments de todos os pedidos criados na ultima hora). Mantem o limite de 5
--      por pedido e o GRANT so a service_role (CREATE OR REPLACE preserva a ACL).
--      Ja existente e mantido: max 3 pedidos awaiting_payment e 5 pedidos/10 min por usuario.
--   A3 delete_order_admin: usa is_admin() em vez de e-mail literal.
--      handle_new_user: so concede admin se o e-mail do auth.users estiver confirmado.
--
-- ROLLBACK (manual):
--   A1: reaplicar create_order da scripts/027 (ou do backup do pg_get_functiondef anterior).
--   A2: remover o bloco "limite por usuario/hora" da funcao (recriar a versao anterior).
--   A3: recriar as funcoes com a checagem por e-mail (versao anterior, abaixo nos comentarios da 013).

BEGIN;

-- ---------------------------------------------------------------------------
-- A1. create_order: contar pedidos online ainda nao pagos no limite por usuario do cupom
-- ---------------------------------------------------------------------------
DO $patch$
DECLARE
  v_oid oid;
  v_def text;
  v_old constant text :=
    'SELECT count(*) INTO v_uses FROM public.user_coupon_uses WHERE user_id = v_uid AND coupon_id = v_coupon.id;';
  v_new constant text :=
    'SELECT count(*) INTO v_uses FROM public.user_coupon_uses WHERE user_id = v_uid AND coupon_id = v_coupon.id;' || E'\n'
    || '        -- 038: conta pedidos online ainda nao pagos (uso so e gravado em confirm_coupon_use)' || E'\n'
    || '        v_uses := v_uses + (SELECT count(*) FROM public.orders o_aw WHERE o_aw.user_id = v_uid AND o_aw.status = ''awaiting_payment'' AND upper(o_aw.coupon_code) = upper(v_coupon.code) AND NOT EXISTS (SELECT 1 FROM public.user_coupon_uses u_aw WHERE u_aw.order_id = o_aw.id));';
BEGIN
  SELECT p.oid INTO v_oid
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'create_order';
  IF v_oid IS NULL THEN
    RAISE EXCEPTION '038: create_order nao encontrada';
  END IF;

  v_def := pg_get_functiondef(v_oid);

  IF position('038: conta pedidos online ainda nao pagos' IN v_def) > 0 THEN
    RAISE NOTICE '038: create_order ja corrigida; nada a fazer';
  ELSE
    IF position(v_old IN v_def) = 0 THEN
      RAISE EXCEPTION '038: linha esperada nao encontrada em create_order; corpo mudou, abortando';
    END IF;
    v_def := replace(v_def, v_old, v_new);
    EXECUTE v_def;
  END IF;
END
$patch$;

-- ---------------------------------------------------------------------------
-- A2. reserve_card_payment_attempt: limite por usuario/hora
-- ---------------------------------------------------------------------------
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

  -- 038: limite por usuario/hora (soma das tentativas de todos os pedidos da ultima hora)
  SELECT COALESCE(sum(jsonb_array_length(
           CASE WHEN jsonb_typeof(o.metadata->'card_payments') = 'array'
                THEN o.metadata->'card_payments' ELSE '[]'::jsonb END)), 0)::int
    INTO v_hour_attempts
    FROM public.orders o
   WHERE o.user_id = p_user_id
     AND o.created_at > now() - interval '1 hour';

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

-- ---------------------------------------------------------------------------
-- A3. delete_order_admin por is_admin(); handle_new_user so com e-mail confirmado
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.delete_order_admin(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NOT COALESCE(public.is_admin(), FALSE) THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores podem excluir pedidos permanentemente.';
  END IF;

  BEGIN
    DELETE FROM public.user_coupon_uses WHERE order_id = p_order_id;
  EXCEPTION WHEN undefined_table THEN
    NULL;
  END;

  DELETE FROM public.order_items WHERE order_id = p_order_id;
  DELETE FROM public.orders WHERE id = p_order_id;

  RETURN jsonb_build_object('success', true, 'order_id', p_order_id);
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  assigned_role TEXT := 'user';
  v_is_owner boolean := lower(COALESCE(NEW.email, '')) IN ('enzzobaraldo2008@gmail.com', 'maraysis9010@gmail.com');
BEGIN
  -- 038: admin so para e-mail de dono JA CONFIRMADO (evita tomar a conta por cadastro sem confirmar)
  IF v_is_owner AND NEW.email_confirmed_at IS NOT NULL THEN
    assigned_role := 'admin';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    assigned_role
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      role = CASE
        WHEN v_is_owner AND NEW.email_confirmed_at IS NOT NULL THEN 'admin'
        ELSE profiles.role
      END;

  RETURN NEW;
END;
$function$;

COMMIT;

-- ===========================================================================
-- VERIFICACAO POS-APLICACAO (manual)
-- ===========================================================================
-- SELECT position('038: conta pedidos online' IN pg_get_functiondef('public.create_order(text,text,text,text,text,text,text,boolean,text,text,boolean,jsonb,jsonb)'::regprocedure)) > 0 AS create_order_ok;
-- SELECT has_function_privilege('authenticated','public.reserve_card_payment_attempt(uuid,uuid)','EXECUTE') AS auth_exec; -- esperado false
-- SELECT proname FROM pg_proc WHERE pronamespace='public'::regnamespace AND proname IN ('delete_order_admin','handle_new_user') AND pg_get_functiondef(oid) ~* 'enzzobaraldo' ; -- esperado so handle_new_user (com e-mail confirmado)
