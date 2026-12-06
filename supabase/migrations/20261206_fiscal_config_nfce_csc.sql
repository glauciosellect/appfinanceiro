-- NFC-e: guarda só o ID do CSC e se a Contora aceitou. O token do CSC NÃO é guardado aqui.
ALTER TABLE public.fiscal_config
  ADD COLUMN IF NOT EXISTS nfce_csc_id TEXT,
  ADD COLUMN IF NOT EXISTS nfce_csc_ok BOOLEAN NOT NULL DEFAULT false;
