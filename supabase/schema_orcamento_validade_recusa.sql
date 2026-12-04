-- ============================================================
-- ORÇAMENTOS: VALIDADE, RECUSA PELO CLIENTE E VISUALIZAÇÃO
-- ============================================================
-- Arquivo standalone: rode isoladamente no SQL Editor do Supabase. Idempotente e ADITIVO
-- (só colunas novas e funções novas/atualizadas; nada é apagado nem alterado nos dados).
-- Reversão: ALTER TABLE public.pedidos DROP COLUMN validade_dias, recusado_em, recusa_motivo,
--           visto_em, visualizacoes;  e recriar aceitar_orcamento_por_token da versão anterior
--           (schema_orcamento_pdf.sql).
--
-- O que muda:
--   1) pedidos: validade_dias (nulo = sem validade), recusado_em, recusa_motivo, visto_em, visualizacoes.
--   2) registrar_visualizacao_orcamento(token): conta a abertura do link pelo cliente (aviso ao dono).
--   3) recusar_orcamento_por_token(token, motivo): cliente recusa pelo link.
--   4) aceitar_orcamento_por_token: passa a recusar o aceite se o orçamento já foi recusado
--      ou se está vencido (data do orçamento + validade_dias). Orçamentos antigos não têm validade: seguem aceitáveis.
-- ============================================================

ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS validade_dias INTEGER CHECK (validade_dias IS NULL OR (validade_dias BETWEEN 1 AND 365));
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS recusado_em TIMESTAMPTZ;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS recusa_motivo TEXT;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS visto_em TIMESTAMPTZ;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS visualizacoes INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.registrar_visualizacao_orcamento(p_token UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.pedidos
  SET visto_em = COALESCE(visto_em, NOW()), visualizacoes = visualizacoes + 1
  WHERE token_publico = p_token AND deleted_at IS NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.recusar_orcamento_por_token(p_token UUID, p_motivo TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.pedidos
  SET recusado_em = NOW(), recusa_motivo = NULLIF(left(trim(COALESCE(p_motivo, '')), 500), '')
  WHERE token_publico = p_token AND deleted_at IS NULL
    AND aceito_em IS NULL AND recusado_em IS NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.aceitar_orcamento_por_token(p_token UUID, p_ip TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.pedidos
  SET aceito_em = NOW(), aceito_ip = p_ip
  WHERE token_publico = p_token AND deleted_at IS NULL
    AND aceito_em IS NULL AND recusado_em IS NULL
    AND (validade_dias IS NULL OR CURRENT_DATE <= data_pedido + validade_dias);
END;
$$;

GRANT EXECUTE ON FUNCTION public.registrar_visualizacao_orcamento(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recusar_orcamento_por_token(UUID, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.aceitar_orcamento_por_token(UUID, TEXT) TO anon, authenticated;
