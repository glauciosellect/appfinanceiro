-- ============================================================
-- RECIBOS DO CLIENTE (emitidos pelo dono; verificáveis por link/QR sem login)
-- ============================================================
-- Standalone, idempotente e ADITIVO. Reversão:
--   DROP FUNCTION public.get_recibo_cliente_publico(UUID); DROP TABLE public.recibos_cliente;
CREATE TABLE IF NOT EXISTS public.recibos_cliente (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  numero          TEXT NOT NULL DEFAULT '',
  token_publico   UUID NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  pedido_id       UUID REFERENCES public.pedidos(id) ON DELETE SET NULL,
  cliente_id      UUID,
  cliente_nome    TEXT NOT NULL,
  cliente_documento TEXT NOT NULL DEFAULT '',
  valor           NUMERIC(14,2) NOT NULL CHECK (valor > 0),
  saldo           NUMERIC(14,2),
  forma_pagamento TEXT NOT NULL DEFAULT '',
  referente       TEXT NOT NULL DEFAULT '',
  data_recibo     DATE NOT NULL DEFAULT CURRENT_DATE,
  emissor         JSONB NOT NULL DEFAULT '{}'::jsonb,   -- nome, documento, endereco, telefone, email, logo_url (foto do momento)
  assinatura      TEXT CHECK (assinatura IS NULL OR length(assinatura) < 300000),
  cancelado_em    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, numero)
);
CREATE INDEX IF NOT EXISTS idx_recibos_cliente_user ON public.recibos_cliente (user_id, created_at DESC);

-- Número sequencial por usuário e ano: 2026-0001, 2026-0002...
CREATE OR REPLACE FUNCTION public.recibos_cliente_numerar() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE ano TEXT := to_char(COALESCE(NEW.data_recibo, CURRENT_DATE), 'YYYY'); prox INT;
BEGIN
  IF COALESCE(NEW.numero, '') <> '' THEN RETURN NEW; END IF;
  PERFORM pg_advisory_xact_lock(hashtext(NEW.user_id::text));
  SELECT COALESCE(MAX(split_part(numero, '-', 2)::INT), 0) + 1 INTO prox
    FROM public.recibos_cliente WHERE user_id = NEW.user_id AND numero LIKE ano || '-%';
  NEW.numero := ano || '-' || lpad(prox::TEXT, 4, '0');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_recibos_cliente_numerar ON public.recibos_cliente;
CREATE TRIGGER trg_recibos_cliente_numerar BEFORE INSERT ON public.recibos_cliente
  FOR EACH ROW EXECUTE FUNCTION public.recibos_cliente_numerar();

ALTER TABLE public.recibos_cliente ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "recibos_cliente_own" ON public.recibos_cliente;
CREATE POLICY "recibos_cliente_own" ON public.recibos_cliente
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Página pública de verificação: só quem tem o token vê, e sem telefone nem ids internos.
CREATE OR REPLACE FUNCTION public.get_recibo_cliente_publico(p_token UUID)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT to_jsonb(x) FROM (
    SELECT numero, cliente_nome, cliente_documento, valor, saldo, forma_pagamento, referente,
           data_recibo, emissor, assinatura, cancelado_em, created_at
    FROM public.recibos_cliente WHERE token_publico = p_token
  ) x;
$$;
GRANT EXECUTE ON FUNCTION public.get_recibo_cliente_publico(UUID) TO anon, authenticated;
