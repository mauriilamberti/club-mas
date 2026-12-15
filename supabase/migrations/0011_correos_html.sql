-- Los correos pasan a tener diseño de marca: se guarda también la versión con diseño,
-- para verla en el panel tal como le llega a la persona.
alter table correos add column if not exists html text not null default '';
