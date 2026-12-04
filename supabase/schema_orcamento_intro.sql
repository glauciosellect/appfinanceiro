-- ============================================================
-- ORÇAMENTOS NO SYNCROMONEY INTRO (fase 1a)
-- ============================================================
-- Arquivo standalone: rode isoladamente no SQL Editor do Supabase. Idempotente e ADITIVO.
-- NÃO foi aplicado no banco: precisa de OK do Chefe (banco é decisão vermelha).
--
-- O que muda:
--   1) pedido_itens.item_id passa a aceitar nulo: item digitado na hora, sem cadastro.
--      (itens existentes não mudam; o PRO continua gravando item_id normalmente)
--   2) get_orcamento_publico e get_orcamento_marca passam a usar os dados da loja do INTRO
--      (intro_config: nome, CNPJ/CPF, telefone, endereço, logo) quando o usuário NÃO tem
--      perfil_empresa/fiscal_config. Quem já tinha esses dados continua igual: eles têm prioridade.
-- ============================================================

ALTER TABLE public.pedido_itens ALTER COLUMN item_id DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.get_orcamento_publico(p_token UUID)
RETURNS TABLE (
  pedido JSONB,
  itens JSONB,
  fiscal_config JSONB,
  cliente JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_pedido public.pedidos%ROWTYPE;
BEGIN
  SELECT * INTO v_pedido FROM public.pedidos WHERE token_publico = p_token AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  RETURN QUERY SELECT
    to_jsonb(v_pedido),
    COALESCE((SELECT jsonb_agg(to_jsonb(pi)) FROM public.pedido_itens pi WHERE pi.pedido_id = v_pedido.id), '[]'::jsonb),
    COALESCE(
      (SELECT to_jsonb(fc) FROM public.fiscal_config fc WHERE fc.user_id = v_pedido.user_id),
      (SELECT jsonb_build_object(
          'razao_social', ic.nome_loja,
          'cnpj', ic.cnpj_cpf,
          'telefone', ic.telefone,
          'logradouro', ic.endereco,
          'logo_url', ic.logo_url,
          'mostrar_logo', true, 'mostrar_cnpj', true, 'mostrar_endereco', true,
          'mostrar_telefone', true, 'mostrar_email', true)
         FROM public.intro_config ic WHERE ic.user_id = v_pedido.user_id),
      '{}'::jsonb
    ),
    (SELECT to_jsonb(c) FROM public.clientes c WHERE c.id = v_pedido.cliente_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_orcamento_publico(UUID) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_orcamento_marca(p_token UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'nome', COALESCE(NULLIF(btrim(pe.nome_fantasia), ''),
                     NULLIF(btrim(pe.razao_social), ''), NULLIF(btrim(fc.razao_social), ''),
                     NULLIF(btrim(ic.nome_loja), '')),
    'logo_url', COALESCE(NULLIF(btrim(pe.logo_url), ''), NULLIF(btrim(fc.logo_url), ''),
                         NULLIF(btrim(ic.logo_url), '')),
    'numero', p.numero_sequencial,
    'total', p.total
  )
  FROM public.pedidos p
  LEFT JOIN public.perfil_empresa pe ON pe.user_id = p.user_id
  LEFT JOIN public.fiscal_config fc ON fc.user_id = p.user_id
  LEFT JOIN public.intro_config ic ON ic.user_id = p.user_id
  WHERE p.token_publico = p_token AND p.deleted_at IS NULL;
$$;

GRANT EXECUTE ON FUNCTION public.get_orcamento_marca(UUID) TO anon, authenticated;
