-- Empresas: cuando la empresa transfiere, la propuesta queda pagada y entra como aporte confirmado.
alter table propuestas_empresa drop constraint if exists propuestas_empresa_estado_check;
alter table propuestas_empresa add constraint propuestas_empresa_estado_check
  check (estado in ('nueva', 'contactada', 'acordada', 'pagada', 'descartada'));
alter table propuestas_empresa add column if not exists pagado integer;
alter table propuestas_empresa add column if not exists pagada_el timestamptz;
alter table propuestas_empresa add column if not exists aporte_id uuid references aportes(id) on delete set null;
