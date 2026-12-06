-- NF-e (Simples Nacional / MEI): tributação por produto.
-- Aditiva e idempotente. Colunas nulas = comportamento atual (origem 0, CSOSN 400).
ALTER TABLE public.produtos_fiscais
  ADD COLUMN IF NOT EXISTS icms_origem SMALLINT,
  ADD COLUMN IF NOT EXISTS icms_csosn  TEXT;

ALTER TABLE public.produtos_fiscais DROP CONSTRAINT IF EXISTS produtos_fiscais_icms_origem_chk;
ALTER TABLE public.produtos_fiscais ADD CONSTRAINT produtos_fiscais_icms_origem_chk
  CHECK (icms_origem IS NULL OR icms_origem BETWEEN 0 AND 8);

ALTER TABLE public.produtos_fiscais DROP CONSTRAINT IF EXISTS produtos_fiscais_icms_csosn_chk;
ALTER TABLE public.produtos_fiscais ADD CONSTRAINT produtos_fiscais_icms_csosn_chk
  CHECK (icms_csosn IS NULL OR icms_csosn IN ('101','102','103','201','202','203','300','400','500','900'));
