-- ============================================================
-- GOOGLE AGENDA: conexão por usuário + ID do evento no serviço
-- ============================================================
-- Standalone, idempotente e ADITIVO. Reversão:
--   ALTER TABLE public.pedidos DROP COLUMN google_event_id; DROP TABLE public.google_agenda_conexoes;
-- Tokens ficam SÓ no servidor: a tabela tem RLS ligada e nenhuma política, e o acesso do navegador é revogado.
CREATE TABLE IF NOT EXISTS public.google_agenda_conexoes (
  user_id       UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT,
  calendar_id   TEXT NOT NULL DEFAULT 'primary',
  access_token  TEXT,
  refresh_token TEXT,
  token_expiry  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.google_agenda_conexoes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.google_agenda_conexoes FROM anon, authenticated;

ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS google_event_id TEXT;
