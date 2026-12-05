-- ============================================================
-- EQUIPE (versão leve, sem login separado): pessoas + responsável pelo serviço
-- ============================================================
-- Standalone, idempotente e ADITIVO. Reversão:
--   ALTER TABLE public.pedidos DROP COLUMN responsavel_id, DROP COLUMN responsavel_nome; DROP TABLE public.equipe_membros;
CREATE TABLE IF NOT EXISTS public.equipe_membros (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome       TEXT NOT NULL,
  telefone   TEXT NOT NULL DEFAULT '',
  ativo      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_equipe_membros_user ON public.equipe_membros (user_id);
ALTER TABLE public.equipe_membros ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "equipe_membros_own" ON public.equipe_membros;
CREATE POLICY "equipe_membros_own" ON public.equipe_membros
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS responsavel_id UUID REFERENCES public.equipe_membros(id) ON DELETE SET NULL;
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS responsavel_nome TEXT;
