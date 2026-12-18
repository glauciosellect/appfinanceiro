-- Conversão de COMPRA enviada ao Google Ads a partir do webhook do Asaas.
-- Uma linha por usuário (só a PRIMEIRA cobrança paga conta como compra; renovações não).
-- O gclid (código do clique do anúncio) NÃO fica nesta tabela até o pagamento: ele vai no
-- cadastro (user_metadata do Supabase Auth) e é copiado aqui só quando a venda acontece.
-- Aditiva e idempotente. Só a service role escreve/lê (RLS ligada, sem política).
CREATE TABLE IF NOT EXISTS public.conversoes_google_ads (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  asaas_payment_id TEXT NOT NULL,
  gclid         TEXT,
  valor         NUMERIC(10,2) NOT NULL,
  plano         TEXT,
  pago_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- pendente: aguardando envio | enviada | sem_gclid (venda sem clique de anúncio) | erro
  status        TEXT NOT NULL DEFAULT 'pendente'
                CHECK (status IN ('pendente','enviada','sem_gclid','erro')),
  erro          TEXT,
  enviada_em    TIMESTAMPTZ,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS conversoes_google_ads_status_idx
  ON public.conversoes_google_ads (status);

ALTER TABLE public.conversoes_google_ads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.conversoes_google_ads FROM anon, authenticated;
