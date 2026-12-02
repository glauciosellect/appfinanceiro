-- DRE por competência, etapa 1 (só acrescenta: nenhuma linha existente é alterada ou apagada).
-- 1) Data de competência: quando a receita foi ganha / o custo ocorreu.
--    Linhas antigas ficam NULL; o app usa a data de criação como padrão para elas.
--    Linhas novas recebem a data de hoje (horário de Brasília) se o app não informar.
ALTER TABLE public.contas_pagar   ADD COLUMN IF NOT EXISTS data_competencia DATE DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date);
ALTER TABLE public.contas_receber ADD COLUMN IF NOT EXISTS data_competencia DATE DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date);
ALTER TABLE public.transactions   ADD COLUMN IF NOT EXISTS data_competencia DATE DEFAULT ((now() AT TIME ZONE 'America/Sao_Paulo')::date);

CREATE INDEX IF NOT EXISTS idx_contas_pagar_competencia   ON public.contas_pagar(user_id, data_competencia);
CREATE INDEX IF NOT EXISTS idx_contas_receber_competencia ON public.contas_receber(user_id, data_competencia);
CREATE INDEX IF NOT EXISTS idx_transactions_competencia   ON public.transactions(user_id, data_competencia);

-- 2) Plano de contas: cada conta pertence a um bloco do DRE.
CREATE TABLE IF NOT EXISTS public.plano_contas (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  codigo     TEXT,
  nome       TEXT NOT NULL,
  grupo_dre  TEXT NOT NULL CHECK (grupo_dre IN
             ('receita_bruta','deducao','custo','despesa_operacional','receita_financeira','despesa_financeira','imposto_lucro','fora_resultado')),
  natureza   TEXT NOT NULL CHECK (natureza IN ('receita','despesa')),
  ativo      BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_plano_contas_user_id ON public.plano_contas(user_id);

ALTER TABLE public.plano_contas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "plano_contas_select" ON public.plano_contas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "plano_contas_insert" ON public.plano_contas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "plano_contas_update" ON public.plano_contas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "plano_contas_delete" ON public.plano_contas FOR DELETE USING (auth.uid() = user_id);

ALTER TABLE public.categorias     ADD COLUMN IF NOT EXISTS plano_conta_id UUID REFERENCES public.plano_contas(id) ON DELETE SET NULL;
ALTER TABLE public.contas_pagar   ADD COLUMN IF NOT EXISTS plano_conta_id UUID REFERENCES public.plano_contas(id) ON DELETE SET NULL;
ALTER TABLE public.contas_receber ADD COLUMN IF NOT EXISTS plano_conta_id UUID REFERENCES public.plano_contas(id) ON DELETE SET NULL;
