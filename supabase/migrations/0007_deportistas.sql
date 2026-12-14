-- Deportistas independientes: una entidad puede ser un club, una persona o una pareja.
alter table clubes add column if not exists tipo text not null default 'club'
  check (tipo in ('club', 'deportista', 'pareja'));
alter table clubes add column if not exists disciplina text not null default '';
-- Federación, asociación, club o escuela que conoce al deportista y responde por él.
alter table clubes add column if not exists aval_entidad text not null default '';
alter table clubes add column if not exists aval_contacto text not null default '';
-- Club + revisó el DNI de cada integrante (y del tutor, si hay un menor).
alter table clubes add column if not exists identidad_verificada boolean not null default false;
alter table clubes add column if not exists menor boolean not null default false;
alter table clubes add column if not exists tutor text not null default '';

-- Competencia para la que se junta la plata.
alter table proyectos add column if not exists competencia text not null default '';
alter table proyectos add column if not exists competencia_fecha date;
alter table proyectos add column if not exists competencia_lugar text not null default '';
-- Si el torneo no se hizo o el deportista no viajó: qué pasó y a qué competencia pasó la plata.
alter table proyectos add column if not exists competencia_nota text not null default '';
