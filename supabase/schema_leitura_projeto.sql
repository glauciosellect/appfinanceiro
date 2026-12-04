-- Leitura de projeto em PDF por IA (PRO/PREMIUM). ADITIVO: só cria uma tabela nova.
-- Cada leitura gasta IA; esta tabela conta a franquia mensal (2/mês) e o gasto total (teto).
CREATE TABLE IF NOT EXISTS public.leituras_projeto (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mes text NOT NULL,                       -- 'AAAA-MM'
  tokens_entrada integer NOT NULL DEFAULT 0,
  tokens_saida integer NOT NULL DEFAULT 0,
  custo_usd numeric(10,4) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS leituras_projeto_user_mes_idx ON public.leituras_projeto (user_id, mes);
ALTER TABLE public.leituras_projeto ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS leituras_projeto_select_proprio ON public.leituras_projeto;
CREATE POLICY leituras_projeto_select_proprio ON public.leituras_projeto FOR SELECT USING (auth.uid() = user_id);
-- Gravação só pelo servidor (service role), nunca pelo navegador.
