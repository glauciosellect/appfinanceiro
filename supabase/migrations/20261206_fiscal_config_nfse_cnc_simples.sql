-- NFS-e padrão nacional: IM no CNC e percentual total de tributos do Simples.
-- Aditiva e idempotente.
ALTER TABLE public.fiscal_config
  ADD COLUMN IF NOT EXISTS nfse_im_no_cnc BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS nfse_aliquota_total_sn NUMERIC(5,2);
