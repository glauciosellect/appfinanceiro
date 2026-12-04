-- ============================================================
-- ORÇAMENTO: ASSINATURA DO CLIENTE COM O DEDO NO ACEITE
-- ============================================================
-- Standalone, idempotente e ADITIVO. Reversão: ALTER TABLE public.pedidos DROP COLUMN assinatura_cliente, assinatura_nome;
--   DROP FUNCTION public.aceitar_orcamento_assinado(UUID, TEXT, TEXT, TEXT);
-- A assinatura é uma imagem PNG pequena (data URL), limitada a ~200 KB no servidor.
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS assinatura_cliente TEXT;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS assinatura_nome TEXT;

CREATE OR REPLACE FUNCTION public.aceitar_orcamento_assinado(p_token UUID, p_ip TEXT, p_assinatura TEXT, p_nome TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_assinatura IS NOT NULL AND (left(p_assinatura, 22) <> 'data:image/png;base64,' OR length(p_assinatura) > 280000) THEN
    RAISE EXCEPTION 'Assinatura inválida';
  END IF;
  UPDATE public.pedidos
  SET aceito_em = NOW(), aceito_ip = p_ip,
      assinatura_cliente = p_assinatura,
      assinatura_nome = NULLIF(left(trim(COALESCE(p_nome, '')), 120), '')
  WHERE token_publico = p_token AND deleted_at IS NULL
    AND aceito_em IS NULL AND recusado_em IS NULL
    AND (validade_dias IS NULL OR CURRENT_DATE <= data_pedido + validade_dias);
END;
$$;

GRANT EXECUTE ON FUNCTION public.aceitar_orcamento_assinado(UUID, TEXT, TEXT, TEXT) TO anon, authenticated;
