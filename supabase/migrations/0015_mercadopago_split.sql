-- Mercado Pago con reparto: cada entidad conecta su cuenta y cobra ahí; Club + recibe su comisión en el mismo pago.
-- Las credenciales de la entidad se guardan cifradas (ver lib/claves.ts).
alter table clubes add column if not exists mp_token text;
alter table clubes add column if not exists mp_refresh text;
alter table clubes add column if not exists mp_token_vence timestamptz;
alter table clubes add column if not exists mp_conectado_el timestamptz;
-- Comisión que Mercado Pago ya le pasó a Club + al cobrar este aporte.
alter table aportes add column if not exists comision_cobrada integer not null default 0;
