-- Cuándo se acordó una propuesta: desde ahí cuenta la igualación de aportes.
alter table propuestas_empresa add column if not exists acordada_el timestamptz;
