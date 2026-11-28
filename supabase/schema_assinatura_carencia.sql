-- ============================================================
-- ASSINATURAS — carência de 3 dias para pagamento em atraso
-- ============================================================
-- Quando uma cobrança vence sem pagamento (webhook PAYMENT_OVERDUE do Asaas),
-- o cliente continua com acesso por 3 dias, vendo uma faixa de aviso com o
-- link da fatura. Depois disso o acesso é bloqueado.
--
--   vencido_desde  : data de vencimento da cobrança em atraso (base da carência)
--   link_pagamento : invoiceUrl da cobrança no Asaas (página de pagamento)
--
-- Ambas voltam a NULL quando o pagamento é confirmado. Aditivo e seguro para
-- rodar mais de uma vez.
-- ============================================================

ALTER TABLE public.assinaturas ADD COLUMN IF NOT EXISTS vencido_desde  DATE;
ALTER TABLE public.assinaturas ADD COLUMN IF NOT EXISTS link_pagamento TEXT;
