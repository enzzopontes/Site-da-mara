-- 037_fix_current_user_auth_bypass.sql
-- ESCRITA, NAO APLICADA. Revisar e aplicar manualmente (editor SQL do Supabase, como postgres).
--
-- PROBLEMA
--   Funcoes SECURITY DEFINER (dono postgres) autorizavam por
--   `CURRENT_USER IN ('postgres','supabase_admin')`. Dentro de uma funcao definer o
--   CURRENT_USER e sempre o dono, entao a checagem sempre passava e nunca barrava ninguem.
--
-- CORRECOES
--   S-01/S-04  protect_profiles_role: trava role e colunas de controle de profiles
--              (inclui loyalty_*). Passa a ser SECURITY INVOKER (ver DECISAO abaixo).
--   S-02       merge_order_metadata: ramo "escreve tudo" so para privilegiado; dono do pedido
--              passa pela allowlist (mantida identica).
--   S-03       apply_payment_result: REVOKE de PUBLIC/anon/authenticated, GRANT service_role
--              (todas as sobrecargas, via pg_proc). Corpo NAO recriado.
--   S-05       refund_coupon_on_order_cancel: ausente em producao; nada a fazer.
--   extra      dispatch_admin_new_order_push: autorizacao corrigida; corpo igual ao da 025.
--
-- DECISAO DE AUTORIZACAO (Supabase/PostgREST)
--   * PostgREST conecta como `authenticator` e faz SET LOCAL ROLE anon|authenticated|service_role.
--     Logo: SESSION_USER = 'authenticator' em TODA chamada de API (inclusive service_role);
--     CURRENT_USER = role efetiva, mas dentro de funcao definer vira o dono.
--     O papel do JWT vem de request.jwt.claim.role (legado) ou request.jwt.claims->>'role' (SEC-12).
--   * Em funcoes DEFINER (merge_order_metadata, refund..., dispatch...):
--       privilegiado = public.is_privileged_caller()  [claim service_role OU SESSION_USER fora
--                      de authenticator/anon/authenticated = conexao direta/painel/pg_cron]
--                      OU public.is_admin().
--   * No trigger de profiles a pergunta e outra: "quem executou o UPDATE?". Se o trigger for
--     SECURITY INVOKER, CURRENT_USER dentro dele e:
--       - 'authenticated'/'anon' quando o cliente faz UPDATE/INSERT direto via PostgREST (BLOQUEAR);
--       - o dono (postgres) quando o UPDATE vem de dentro de RPC definer legitima
--         (admin_add_admin/admin_remove_admin, process_order_loyalty, redeem_loyalty_reward,
--         request_account_deletion, handle_new_user) (PERMITIR);
--       - service_role / postgres em chamadas diretas (PERMITIR).
--     Assim as RPCs legitimas NAO precisam ser recriadas nem receber flag set_config, e nao ha
--     GUC que o cliente possa forjar. Privilegio de EXECUTE da funcao de trigger nao e checado
--     em tempo de disparo (so no CREATE TRIGGER), entao o REVOKE existente continua valido.
--
-- COLUNAS DE profiles QUE O CLIENTE GRAVA LEGITIMAMENTE (grep site + app):
--   full_name, phone, cpf, notify_orders_push, notify_promo_push|email|whatsapp|sms,
--   updated_at, e `email` (upsert envia o proprio e-mail da sessao).
--   Bloqueadas p/ nao privilegiado: id, role, created_at, loyalty_orders_count,
--   loyalty_rewards_claimed, loyalty_last_reward_at (RAISE 42501).
--   email: so aceito se igual ao e-mail do JWT; senao e restaurado (OLD) em vez de RAISE, para
--   nao quebrar upsert do cliente com JWT defasado apos troca de e-mail. Isso tambem fecha o
--   vetor de se passar por "dono" em admin_add_admin (que identifica o dono por profiles.email).
--
-- ROLLBACK (reverter manualmente, nesta ordem):
--   1. Restaurar protect_profiles_role da scripts/025 (linhas 5-40) e recriar o trigger:
--        DROP TRIGGER IF EXISTS trigger_protect_profiles_role ON public.profiles;
--        CREATE TRIGGER trigger_protect_profiles_role BEFORE INSERT OR UPDATE ON public.profiles
--          FOR EACH ROW EXECUTE FUNCTION public.protect_profiles_role();
--      (a 025 e SECURITY DEFINER; reaplicar o CREATE OR REPLACE dela troca de volta.)
--      ATENCAO: o rollback REABRE S-01/S-04 (cliente vira admin / fidelidade infinita).
--      Use so em emergencia e corrija a causa logo depois.
--   2. Restaurar merge_order_metadata (025:269-346), refund_coupon_on_order_cancel (025:76-110) e
--      dispatch_admin_new_order_push (025:113-266) reaplicando esses blocos.
--   3. apply_payment_result (so se algum chamador legitimo quebrar):
--        GRANT EXECUTE ON FUNCTION public.apply_payment_result(uuid, text, text, numeric, text)
--          TO PUBLIC;   -- nao recomendado; preferir corrigir o chamador para service_role.
--   4. DROP FUNCTION IF EXISTS public.is_privileged_caller();  (so apos reverter 1-2)

BEGIN;

-- ---------------------------------------------------------------------------
-- 0. Helper: chamador privilegiado (para funcoes SECURITY DEFINER)
--    SECURITY INVOKER de proposito: session_user e claims nao mudam em definer, e nao
--    queremos que o dono mascare o chamador.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_privileged_caller()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SECURITY INVOKER
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE
  v_role text;
  v_claims text;
BEGIN
  v_role := nullif(current_setting('request.jwt.claim.role', true), '');

  IF v_role IS NULL THEN
    v_claims := nullif(current_setting('request.jwt.claims', true), '');
    IF v_claims IS NOT NULL THEN
      BEGIN
        v_role := (v_claims::jsonb) ->> 'role';
      EXCEPTION WHEN others THEN
        v_role := NULL;
      END;
    END IF;
  END IF;

  IF v_role = 'service_role' THEN
    RETURN true;
  END IF;

  -- Conexao direta (painel/SQL editor/pg_cron/migrations): SESSION_USER nao e papel de API.
  -- Lista de PERMISSAO (revisao qa-security): so logins de dono/painel; servicos internos do
  -- Supabase (storage/auth/realtime) nao entram.
  RETURN session_user IN ('postgres', 'supabase_admin', 'dashboard_user');
END;
$function$;

REVOKE ALL ON FUNCTION public.is_privileged_caller() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_privileged_caller() TO anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 1. S-01 / S-04: protect_profiles_role (SECURITY INVOKER)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profiles_role()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY INVOKER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_priv boolean;
  v_jwt_email text := lower(COALESCE(auth.jwt() ->> 'email', ''));
  v_col text;
  -- Colunas de controle: nunca alteradas por cliente (a coluna pode nao existir em algum
  -- ambiente; a comparacao via jsonb e tolerante a isso).
  v_locked constant text[] := ARRAY[
    'id', 'created_at',
    'loyalty_orders_count', 'loyalty_rewards_claimed', 'loyalty_last_reward_at'
  ];
BEGIN
  -- Privilegiado: UPDATE vindo de RPC definer legitima (CURRENT_USER = dono), service_role,
  -- conexao direta do dono/painel, ou admin autenticado.
  v_priv := current_user NOT IN ('anon', 'authenticated', 'authenticator')
            OR public.is_privileged_caller()
            OR public.is_admin();

  IF v_priv THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role IS DISTINCT FROM 'user' THEN
      NEW.role := 'user';
    END IF;
    -- zera campos de controle (jsonb_populate_record ignora chaves de colunas inexistentes)
    NEW := jsonb_populate_record(
      NEW,
      jsonb_build_object(
        'loyalty_orders_count', 0,
        'loyalty_rewards_claimed', 0,
        'loyalty_last_reward_at', NULL
      )
    );
    -- e-mail do perfil so pode ser o da propria sessao
    IF NEW.email IS NOT NULL AND v_jwt_email <> '' AND lower(NEW.email) <> v_jwt_email THEN
      NEW.email := v_jwt_email;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      IF COALESCE(OLD.role, 'user') IN ('user', 'customer')
         AND COALESCE(NEW.role, 'user') IN ('user', 'customer') THEN
        NEW.role := OLD.role;  -- troca user<->customer e ignorada, como na 025
      ELSE
        RAISE EXCEPTION 'Acesso negado: nao e permitido alterar o proprio cargo (role).'
          USING ERRCODE = '42501';
      END IF;
    END IF;

    FOREACH v_col IN ARRAY v_locked LOOP
      IF (to_jsonb(NEW) -> v_col) IS DISTINCT FROM (to_jsonb(OLD) -> v_col) THEN
        RAISE EXCEPTION 'Acesso negado: a coluna % do perfil nao pode ser alterada diretamente.', v_col
          USING ERRCODE = '42501';
      END IF;
    END LOOP;

    IF NEW.email IS DISTINCT FROM OLD.email
       AND lower(COALESCE(NEW.email, '')) <> v_jwt_email THEN
      NEW.email := OLD.email;
    END IF;

    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.protect_profiles_role() FROM PUBLIC, anon, authenticated;

-- Recria o trigger (garante BEFORE INSERT OR UPDATE, idempotente)
DROP TRIGGER IF EXISTS trigger_protect_profiles_role ON public.profiles;
CREATE TRIGGER trigger_protect_profiles_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profiles_role();

-- ---------------------------------------------------------------------------
-- 2. S-02: merge_order_metadata (corpo = 025:269-346; so a checagem de privilegio mudou)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.merge_order_metadata(order_id uuid, patch jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_caller uuid := auth.uid();
  v_order_user_id uuid;
  v_order_status text;
  v_clean_patch jsonb := '{}'::jsonb;
  v_result jsonb;
  v_re constant text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
BEGIN
  IF patch IS NULL OR jsonb_typeof(patch) <> 'object' THEN
    RAISE EXCEPTION 'patch must be a JSON object';
  END IF;

  SELECT o.user_id, o.status
  INTO v_order_user_id, v_order_status
  FROM public.orders o
  WHERE o.id = merge_order_metadata.order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'order % not found', order_id
      USING ERRCODE = 'P0002';
  END IF;

  IF public.is_privileged_caller() OR public.is_admin() THEN
    v_clean_patch := patch;
  ELSE
    IF v_caller IS NULL OR v_order_user_id IS DISTINCT FROM v_caller THEN
      RAISE EXCEPTION 'Not authorized to update metadata for order %', order_id
        USING ERRCODE = '42501';
    END IF;

    IF v_order_status NOT IN ('pending', 'awaiting_payment') THEN
      RAISE EXCEPTION 'Not allowed to modify metadata in current order status'
        USING ERRCODE = '42501';
    END IF;

    IF patch ? 'troco' AND COALESCE(patch->>'troco', '') <> '' THEN
      v_clean_patch := v_clean_patch || jsonb_build_object('troco', left(patch->>'troco', 30));
    END IF;
    IF patch ? 'cep' AND COALESCE(patch->>'cep', '') <> '' THEN
      v_clean_patch := v_clean_patch || jsonb_build_object('cep', left(patch->>'cep', 12));
    END IF;
    IF patch ? 'reference_point' AND COALESCE(patch->>'reference_point', '') <> '' THEN
      v_clean_patch := v_clean_patch || jsonb_build_object('reference_point', left(patch->>'reference_point', 200));
    END IF;
    IF patch ? 'address_id' AND COALESCE(patch->>'address_id', '') ~ v_re THEN
      v_clean_patch := v_clean_patch || jsonb_build_object('address_id', patch->>'address_id');
    END IF;
    IF patch ? 'card_last_four' AND COALESCE(patch->>'card_last_four', '') ~ '^[0-9]{4}$' THEN
      v_clean_patch := v_clean_patch || jsonb_build_object('card_last_four', patch->>'card_last_four');
    END IF;
    IF patch ? 'installments' AND COALESCE(patch->>'installments', '') ~ '^[0-9]{1,2}$' THEN
      v_clean_patch := v_clean_patch || jsonb_build_object('installments', (patch->>'installments')::int);
    END IF;
    IF patch ? 'source' AND (patch->>'source') IN ('app', 'site') THEN
      v_clean_patch := v_clean_patch || jsonb_build_object('source', patch->>'source');
    END IF;
  END IF;

  UPDATE public.orders o
  SET
    metadata = COALESCE(o.metadata, '{}'::jsonb) || v_clean_patch,
    updated_at = now()
  WHERE o.id = merge_order_metadata.order_id
  RETURNING o.metadata INTO v_result;

  RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.merge_order_metadata(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.merge_order_metadata(uuid, jsonb) TO authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. S-03: apply_payment_result somente service_role (todas as sobrecargas, corpo intacto)
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = 'apply_payment_result'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
  END LOOP;
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. S-05: refund_coupon_on_order_cancel NAO existe no banco de producao (verificado em
--    pg_proc em 01/12/2026): nada a corrigir e a funcao NAO deve ser criada por esta migration.
--    (Se algum dia for recriada, a autorizacao deve usar is_privileged_caller()/is_admin().)

-- ---------------------------------------------------------------------------
-- 5. dispatch_admin_new_order_push (corpo = 025:113-266; so a autorizacao mudou)
--    Chamador legitimo: Batatop-app/utils/notifyNewOrder.js:112 (dono do pedido, authenticated).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.dispatch_admin_new_order_push(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_caller uuid := auth.uid();
  v_order record;
  v_tokens text[];
  v_token text;
  v_messages jsonb := '[]'::jsonb;
  v_title text;
  v_subtitle text;
  v_body text;
  v_items text;
  v_order_label text;
  v_total text;
  v_delivery_type text;
  v_address text;
  v_payment text;
  v_phone text;
  v_req_id bigint;
BEGIN
  SELECT
    id, user_id, order_number, total_amount, payment_method, delivery_type,
    customer_address, customer_complement, customer_neighborhood,
    customer_name, customer_phone, notes, status, metadata
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'reason', 'order_not_found');
  END IF;

  IF NOT public.is_privileged_caller()
     AND NOT public.is_admin() THEN
    IF v_caller IS NULL OR v_order.user_id IS DISTINCT FROM v_caller THEN
      RETURN jsonb_build_object('success', false, 'reason', 'unauthorized');
    END IF;
  END IF;

  IF v_order.status = 'awaiting_payment' THEN
    RETURN jsonb_build_object('success', false, 'sent', false, 'reason', 'awaiting_payment');
  END IF;

  IF COALESCE((v_order.metadata->>'admin_push_sent')::boolean, false) IS TRUE THEN
    RETURN jsonb_build_object('success', true, 'sent', false, 'reason', 'already_sent');
  END IF;

  SELECT array_agg(DISTINCT expo_push_token)
  INTO v_tokens
  FROM public.admin_push_tokens
  WHERE expo_push_token IS NOT NULL
    AND (expo_push_token LIKE 'ExponentPushToken[%' OR expo_push_token LIKE 'ExpoPushToken[%');

  IF v_tokens IS NULL OR array_length(v_tokens, 1) = 0 THEN
    RETURN jsonb_build_object('success', false, 'reason', 'no_admin_tokens_registered');
  END IF;

  UPDATE public.orders
  SET metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('admin_push_sent', true)
  WHERE id = p_order_id;

  v_order_label := COALESCE('#' || v_order.order_number::text, '#' || upper(right(p_order_id::text, 4)));
  v_total := 'R$ ' || trim(to_char(COALESCE(v_order.total_amount, 0), 'FM999990.00'));

  IF v_order.delivery_type IN ('retirada', 'pickup') THEN
    v_delivery_type := 'Retirada no Portão de Ferro Preto';
    v_address := 'Portão de Ferro Preto (Loja)';
  ELSE
    v_delivery_type := 'Entrega Delivery';
    v_address := COALESCE(v_order.customer_address, 'Endereço não informado')
      || CASE WHEN v_order.customer_complement IS NOT NULL AND v_order.customer_complement != '' THEN ' (' || v_order.customer_complement || ')' ELSE '' END
      || CASE WHEN v_order.customer_neighborhood IS NOT NULL AND v_order.customer_neighborhood != '' THEN ' - ' || v_order.customer_neighborhood ELSE '' END;
  END IF;

  v_payment := CASE
    WHEN v_order.payment_method = 'pix' THEN 'Pix'
    WHEN v_order.payment_method = 'dinheiro' THEN 'Dinheiro'
    ELSE 'Cartão'
  END;

  v_phone := COALESCE(v_order.customer_phone, '');

  SELECT string_agg(item_row, ' | ')
  INTO v_items
  FROM (
    SELECT quantity || 'x ' || COALESCE(product_name, 'Item') ||
      CASE
        WHEN adicionais IS NOT NULL AND jsonb_array_length(CASE WHEN jsonb_typeof(adicionais) = 'array' THEN adicionais ELSE '[]'::jsonb END) > 0
        THEN ' (+ ' || (
          SELECT string_agg(
            COALESCE(elem->>'name', elem->>'nome', elem#>>'{}'),
            ', '
          )
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(adicionais) = 'array' THEN adicionais ELSE '[]'::jsonb END) elem
        ) || ')'
        ELSE ''
      END AS item_row
    FROM public.order_items
    WHERE order_id = p_order_id
    LIMIT 8
  ) sub;

  IF v_items IS NULL OR v_items = '' THEN
    v_items := 'Itens no pedido';
  END IF;

  v_title := '🚨 NOVO PEDIDO ' || v_order_label || ' • ' || COALESCE(v_order.customer_name, 'Cliente');
  v_subtitle := COALESCE(v_order.customer_name, 'Cliente') || ' — ' || v_total;

  v_body := '💰 ' || v_total || ' (' || v_payment || ')' || E'\n'
         || '📦 ' || v_delivery_type || ' • ' || v_address || E'\n'
         || '🍽️ ' || v_items
         || CASE WHEN v_phone != '' THEN E'\n' || '📞 Tel: ' || v_phone ELSE '' END
         || CASE WHEN v_order.notes IS NOT NULL AND v_order.notes != '' THEN E'\n' || '📝 Obs: ' || v_order.notes ELSE '' END;

  FOREACH v_token IN ARRAY v_tokens LOOP
    v_messages := v_messages || jsonb_build_array(
      jsonb_build_object(
        'to', v_token,
        'sound', 'new_order.mp3',
        'channelId', 'new-orders',
        'priority', 'high',
        'title', v_title,
        'subtitle', v_subtitle,
        'body', v_body,
        'data', jsonb_build_object(
          'orderId', p_order_id,
          'screen', 'admin/pedidos',
          'url', '/admin/pedidos'
        )
      )
    );
  END LOOP;

  SELECT net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := v_messages,
    headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
  ) INTO v_req_id;

  RETURN jsonb_build_object(
    'success', true,
    'tokens_count', array_length(v_tokens, 1),
    'net_request_id', v_req_id
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.dispatch_admin_new_order_push(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dispatch_admin_new_order_push(uuid) TO authenticated, service_role;

COMMIT;

-- ===========================================================================
-- VERIFICACAO POS-APLICACAO (rodar manualmente, nao faz parte da migration)
-- ===========================================================================
-- 1. Privilegios (esperado: apply_payment_result -> anon=false, authenticated=false, service_role=true)
-- SELECT p.oid::regprocedure AS fn,
--        has_function_privilege('anon', p.oid, 'EXECUTE')          AS anon,
--        has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated,
--        has_function_privilege('service_role', p.oid, 'EXECUTE')  AS service_role
--   FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
--  WHERE n.nspname = 'public'
--    AND p.proname IN ('apply_payment_result','merge_order_metadata','refund_coupon_on_order_cancel',
--                      'dispatch_admin_new_order_push','protect_profiles_role','is_privileged_caller');
--
-- 2. Nenhuma funcao restante com o padrao quebrado (esperado: 0 linhas)
-- SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
--  WHERE n.nspname = 'public' AND p.prosecdef
--    AND pg_get_functiondef(p.oid) ~* 'current_user\s+(not\s+)?in\s*\(\s*''postgres''';
--
-- 3. Definicao do trigger e modo da funcao (esperado: prosecdef = false, tgtype BEFORE INSERT OR UPDATE)
-- SELECT proname, prosecdef FROM pg_proc WHERE proname = 'protect_profiles_role';
-- SELECT pg_get_triggerdef(oid) FROM pg_trigger WHERE tgname = 'trigger_protect_profiles_role';
--
-- 4. Teste seguro do UPDATE de role com usuario comum (esperado: ERROR 42501; tudo em ROLLBACK).
--    Trocar <UUID_USER_COMUM> por um id real de profiles com role 'user'.
-- BEGIN;
--   SELECT set_config('request.jwt.claims',
--     json_build_object('sub','<UUID_USER_COMUM>','role','authenticated')::text, true);
--   SET LOCAL ROLE authenticated;
--   UPDATE public.profiles SET role = 'admin' WHERE id = '<UUID_USER_COMUM>';   -- deve falhar
-- ROLLBACK;
-- BEGIN;
--   SELECT set_config('request.jwt.claims',
--     json_build_object('sub','<UUID_USER_COMUM>','role','authenticated')::text, true);
--   SET LOCAL ROLE authenticated;
--   UPDATE public.profiles SET loyalty_orders_count = 10 WHERE id = '<UUID_USER_COMUM>';  -- deve falhar
-- ROLLBACK;
-- BEGIN;  -- fluxo legitimo (esperado: sucesso)
--   SELECT set_config('request.jwt.claims',
--     json_build_object('sub','<UUID_USER_COMUM>','role','authenticated')::text, true);
--   SET LOCAL ROLE authenticated;
--   UPDATE public.profiles SET phone = '11999999999', updated_at = now() WHERE id = '<UUID_USER_COMUM>';
-- ROLLBACK;
--
-- 5. merge_order_metadata como usuario comum em pedido de OUTRO usuario (esperado: 42501) e
--    com chave de controle no proprio pedido (esperado: chave ignorada):
-- BEGIN;
--   SELECT set_config('request.jwt.claims',
--     json_build_object('sub','<UUID_USER_COMUM>','role','authenticated')::text, true);
--   SET LOCAL ROLE authenticated;
--   SELECT public.merge_order_metadata('<ORDER_ID_DO_PROPRIO_USER>'::uuid,
--          '{"payment_status":"approved","paid_at":"2026-01-01","troco":"50"}'::jsonb);  -- so troco entra
-- ROLLBACK;
--
-- 6. RPCs legitimas continuam escrevendo em profiles (rodar como o usuario via app):
--    redeem_loyalty_reward(), admin_add_admin(email) pelo dono, request_account_deletion().
