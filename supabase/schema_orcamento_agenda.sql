-- ============================================================
-- AGENDA DE SERVIÇOS + ORDEM DE SERVIÇO (a partir do orçamento)
-- ============================================================
-- Standalone, idempotente e ADITIVO. Reversão:
--   ALTER TABLE public.pedidos DROP COLUMN servico_data, DROP COLUMN servico_hora, DROP COLUMN servico_local, DROP COLUMN servico_obs, DROP COLUMN servico_concluido_em;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS servico_data DATE;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS servico_hora TEXT;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS servico_local TEXT;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS servico_obs TEXT;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS servico_concluido_em TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_pedidos_servico_data ON public.pedidos (user_id, servico_data) WHERE servico_data IS NOT NULL;
