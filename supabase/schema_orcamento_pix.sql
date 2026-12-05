-- ============================================================
-- PIX NO ORÇAMENTO (código estático "copia e cola" + QR, sem gateway e sem custo)
-- ============================================================
-- Standalone, idempotente e ADITIVO. Reversão: DROP FUNCTION public.get_orcamento_pix(UUID); DROP TABLE public.orcamento_pix_config;
-- Guarda a chave Pix, o nome e a cidade do recebedor por usuário (vale para INTRO, PRO e PREMIUM).
CREATE TABLE IF NOT EXISTS public.orcamento_pix_config (
  user_id        UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  chave_pix      TEXT NOT NULL DEFAULT '',
  nome_recebedor TEXT NOT NULL DEFAULT '',
  cidade         TEXT NOT NULL DEFAULT '',
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.orcamento_pix_config ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "orcamento_pix_config_own" ON public.orcamento_pix_config;
CREATE POLICY "orcamento_pix_config_own" ON public.orcamento_pix_config
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- O cliente (sem login) lê SOMENTE os dados de Pix do dono daquele orçamento, pelo token do link.
CREATE OR REPLACE FUNCTION public.get_orcamento_pix(p_token UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT to_jsonb(x) FROM (
    SELECT c.chave_pix, c.nome_recebedor, c.cidade
    FROM public.pedidos p
    JOIN public.orcamento_pix_config c ON c.user_id = p.user_id
    WHERE p.token_publico = p_token AND p.deleted_at IS NULL AND c.chave_pix <> ''
  ) x;
$$;

GRANT EXECUTE ON FUNCTION public.get_orcamento_pix(UUID) TO anon, authenticated;
