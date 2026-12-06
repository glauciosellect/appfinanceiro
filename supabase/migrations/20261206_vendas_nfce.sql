-- NFC-e emitida a partir da venda do PDV (Premium). Aditiva e idempotente.
-- nfce_status: NULL (sem cupom), 'emitindo', 'pendente' (falhou, pode reenviar), 'processando', 'autorizada', 'rejeitada'
ALTER TABLE public.vendas
  ADD COLUMN IF NOT EXISTS nfce_status TEXT,
  ADD COLUMN IF NOT EXISTS nfce_erro TEXT,
  ADD COLUMN IF NOT EXISTS nfce_numero INTEGER,
  ADD COLUMN IF NOT EXISTS nfce_serie TEXT,
  ADD COLUMN IF NOT EXISTS nfce_chave TEXT,
  ADD COLUMN IF NOT EXISTS nfce_document_id TEXT,
  ADD COLUMN IF NOT EXISTS nfce_ambiente TEXT,
  ADD COLUMN IF NOT EXISTS nfce_emitida_em TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS nfce_tentativas INTEGER NOT NULL DEFAULT 0;
