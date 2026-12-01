-- 043: tira dos clientes a leitura direta de delivery_tracking (so admin/entregador le).
-- APLICAR SOMENTE DEPOIS de: 042 aplicada E app novo (que le delivery_tracking_public) publicado.
-- Apps antigos que ainda leem delivery_tracking perdem o mapa ao vivo apos esta migration.
-- Admin/entregador continuam lendo pela policy delivery_tracking_admin_all (cmd *, is_admin()), verificada no dry-run.
-- Antes de aplicar: SELECT policyname,cmd FROM pg_policies WHERE tablename='delivery_tracking'; (deve restar so a admin_all).
-- Idempotente.
--
-- ROLLBACK (comentado):
--   CREATE POLICY delivery_tracking_select_authorized ON public.delivery_tracking FOR SELECT TO authenticated
--     USING (public.is_admin() OR ((auth.uid() IS NOT NULL) AND EXISTS (SELECT 1 FROM public.orders o
--       WHERE o.user_id = auth.uid() AND o.status = 'out_for_delivery'
--         AND o.id::text = ANY (COALESCE(delivery_tracking.active_order_ids, ARRAY[]::text[])))));

BEGIN;
DROP POLICY IF EXISTS delivery_tracking_select_authorized ON public.delivery_tracking;
COMMIT;
