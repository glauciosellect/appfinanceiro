-- ============================================================
-- ORÇAMENTO ACEITO -> CONTA A RECEBER (sinal + parcelas)
-- ============================================================
-- Standalone, idempotente e ADITIVO. Reversão: ALTER TABLE public.pedidos DROP COLUMN conta_receber_id;
-- Guarda o vínculo para não gerar a cobrança duas vezes.
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS conta_receber_id UUID REFERENCES public.contas_receber(id) ON DELETE SET NULL;
