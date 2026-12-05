-- ============================================================
-- MARGEM / LUCRO DO ORÇAMENTO (custo por item)
-- ============================================================
-- Standalone, idempotente e ADITIVO. Reversão: ALTER TABLE public.pedido_itens DROP COLUMN custo_unitario;
-- Custo unitário é opcional (NULL = não informado). Só o dono vê; não aparece na página do cliente.
ALTER TABLE public.pedido_itens ADD COLUMN IF NOT EXISTS custo_unitario NUMERIC(14,4);
