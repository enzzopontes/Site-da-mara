-- 042: espelho publico e sanitizado do rastreio de entrega (ADITIVO, nao quebra nada).
-- Problema: clientes na mesma corrida liam delivery_tracking inteira, inclusive active_order_ids
-- (ids de pedidos de outros clientes).
-- Solucao: tabela public.delivery_tracking_public (sem active_order_ids nem speed), mantida por
-- trigger SECURITY DEFINER a partir de delivery_tracking. Realtime continua funcionando
-- (RLS: admin, ou cliente com pedido out_for_delivery). O app passa a ler esta tabela.
-- A revogacao do acesso antigo dos clientes fica em 043 (aplicar so depois do app novo no ar).
-- Idempotente.
--
-- ROLLBACK (comentado):
--   DROP TRIGGER IF EXISTS trg_sync_delivery_tracking_public ON public.delivery_tracking;
--   DROP FUNCTION IF EXISTS public.sync_delivery_tracking_public();
--   ALTER PUBLICATION supabase_realtime DROP TABLE public.delivery_tracking_public;
--   DROP TABLE IF EXISTS public.delivery_tracking_public;

BEGIN;

CREATE TABLE IF NOT EXISTS public.delivery_tracking_public (
  id           text PRIMARY KEY,
  driver_lat   double precision,
  driver_lng   double precision,
  heading      double precision,
  is_active    boolean NOT NULL DEFAULT false,
  public_stops jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at   timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_tracking_public ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.delivery_tracking_public FROM PUBLIC;
REVOKE ALL ON TABLE public.delivery_tracking_public FROM anon;
REVOKE ALL ON TABLE public.delivery_tracking_public FROM authenticated;
GRANT SELECT ON TABLE public.delivery_tracking_public TO authenticated;

DROP POLICY IF EXISTS delivery_tracking_public_select ON public.delivery_tracking_public;
CREATE POLICY delivery_tracking_public_select ON public.delivery_tracking_public
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR (
      (SELECT auth.uid()) IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.orders o
        WHERE o.user_id = (SELECT auth.uid())
          AND o.status = 'out_for_delivery'
      )
    )
  );

CREATE OR REPLACE FUNCTION public.sync_delivery_tracking_public()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.delivery_tracking_public WHERE id = OLD.id;
    RETURN OLD;
  END IF;

  INSERT INTO public.delivery_tracking_public
    (id, driver_lat, driver_lng, heading, is_active, public_stops, updated_at)
  VALUES
    (NEW.id, NEW.driver_lat, NEW.driver_lng, NEW.heading,
     COALESCE(NEW.is_active, false), COALESCE(NEW.public_stops, '[]'::jsonb), COALESCE(NEW.updated_at, now()))
  ON CONFLICT (id) DO UPDATE SET
    driver_lat   = EXCLUDED.driver_lat,
    driver_lng   = EXCLUDED.driver_lng,
    heading      = EXCLUDED.heading,
    is_active    = EXCLUDED.is_active,
    public_stops = EXCLUDED.public_stops,
    updated_at   = EXCLUDED.updated_at;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_delivery_tracking_public() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.sync_delivery_tracking_public() FROM anon;
REVOKE ALL ON FUNCTION public.sync_delivery_tracking_public() FROM authenticated;

DROP TRIGGER IF EXISTS trg_sync_delivery_tracking_public ON public.delivery_tracking;
CREATE TRIGGER trg_sync_delivery_tracking_public
  AFTER INSERT OR UPDATE OR DELETE ON public.delivery_tracking
  FOR EACH ROW EXECUTE FUNCTION public.sync_delivery_tracking_public();

-- carga inicial
INSERT INTO public.delivery_tracking_public
  (id, driver_lat, driver_lng, heading, is_active, public_stops, updated_at)
SELECT id, driver_lat, driver_lng, heading, COALESCE(is_active, false),
       COALESCE(public_stops, '[]'::jsonb), COALESCE(updated_at, now())
FROM public.delivery_tracking
ON CONFLICT (id) DO UPDATE SET
  driver_lat = EXCLUDED.driver_lat, driver_lng = EXCLUDED.driver_lng, heading = EXCLUDED.heading,
  is_active = EXCLUDED.is_active, public_stops = EXCLUDED.public_stops, updated_at = EXCLUDED.updated_at;

-- realtime
DO $r$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'delivery_tracking_public'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.delivery_tracking_public;
  END IF;
END
$r$;

COMMIT;
