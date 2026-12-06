-- CNAEs da empresa (principal e secundários), usados na emissão da NFS-e.
alter table public.fiscal_config
  add column if not exists cnaes jsonb not null default '[]'::jsonb;
