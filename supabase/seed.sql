-- Club +: datos de ejemplo para la demo.
-- Los clubes, personas y montos son inventados. Las fechas se calculan desde hoy
-- para que la demo siempre se vea "en curso".

insert into ligas (id, slug, nombre, descripcion) values
  (1, 'liga-jujena-de-futbol', 'Liga Jujeña de Fútbol',
   'La liga de fútbol de San Salvador de Jujuy y alrededores. Es la primera en sumarse a Club +, con tres clubes en el piloto.');

insert into clubes (id, slug, liga_id, nombre, barrio, ciudad, historia, conduccion, actividades, alias, titular, cuit) values
  (1, 'gorriti', 1, 'Club Gorriti', 'Barrio Gorriti', 'San Salvador de Jujuy',
   'Club de barrio con muchos años en la zona. Empezó como un equipo de vecinos y hoy es el lugar donde se juntan las familias cada fin de semana. (Texto de ejemplo: lo escribe el club.)',
   'Presidenta: Rosa Vilte. Tesorero: Daniel Tolaba. Coordinador de inferiores: Hugo Cari. (Nombres de ejemplo.)',
   'Fútbol de inferiores, primera y femenino. Entrenan unos 180 chicos y chicas de 6 a 17 años.',
   'club.gorriti.demo', 'Club Gorriti (ejemplo)', '30-00000000-0'),
  (2, 'el-ceibo', 1, 'Club Deportivo El Ceibo', 'Barrio de ejemplo', 'San Salvador de Jujuy',
   'Club inventado para la demo. Acá va la historia que escribe cada club: cuándo nació, de qué barrio es y qué representa.',
   'Presidente: Mario Flores. Secretaria: Elena Cruz. (Nombres de ejemplo.)',
   'Fútbol infantil y juvenil. Seis categorías y unas 120 personas entrenando.',
   'el.ceibo.demo', 'Club Deportivo El Ceibo (ejemplo)', '30-00000000-0'),
  (3, 'los-lapachos', 1, 'Club Atlético Los Lapachos', 'Barrio de ejemplo', 'Palpalá',
   'Club inventado para la demo. Acá va la historia que escribe cada club: cuándo nació, de qué barrio es y qué representa.',
   'Presidenta: Norma Quispe. Tesorero: Luis Gutiérrez. (Nombres de ejemplo.)',
   'Fútbol y hockey. Cuatro categorías de inferiores y un equipo de veteranos.',
   'los.lapachos.demo', 'Club Atlético Los Lapachos (ejemplo)', '30-00000000-0');

-- Escudos de ejemplo (dibujos simples). Cada club sube el suyo desde su panel.
insert into archivos (id, nombre, tipo, publico, contenido) values ('00000000-0000-4000-8000-000000000001', 'escudo-gorriti.svg', 'image/svg+xml', true, convert_to('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 6 104 20v38c0 28-18 46-44 56C34 104 16 86 16 58V20z" fill="#0B1628"/><path d="M16 30h88v8H16z" fill="#0B74D1"/><text x="60" y="76" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="46" fill="#fff">G</text></svg>', 'UTF8'));
update clubes set escudo_id = '00000000-0000-4000-8000-000000000001' where slug = 'gorriti';
insert into archivos (id, nombre, tipo, publico, contenido) values ('00000000-0000-4000-8000-000000000002', 'escudo-el-ceibo.svg', 'image/svg+xml', true, convert_to('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 6 104 20v38c0 28-18 46-44 56C34 104 16 86 16 58V20z" fill="#B4232C"/><path d="M56 6h8v108h-8z" fill="#fff" opacity=".18"/><text x="60" y="76" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="46" fill="#fff">C</text></svg>', 'UTF8'));
update clubes set escudo_id = '00000000-0000-4000-8000-000000000002' where slug = 'el-ceibo';
insert into archivos (id, nombre, tipo, publico, contenido) values ('00000000-0000-4000-8000-000000000003', 'escudo-los-lapachos.svg', 'image/svg+xml', true, convert_to('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 6 104 20v38c0 28-18 46-44 56C34 104 16 86 16 58V20z" fill="#B83280"/><path d="M16 58 104 20v10L16 68z" fill="#fff" opacity=".22"/><text x="60" y="76" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="46" fill="#fff">L</text></svg>', 'UTF8'));
update clubes set escudo_id = '00000000-0000-4000-8000-000000000003' where slug = 'los-lapachos';

insert into notas_club (club_id, fecha, texto) values
  (1, current_date - 6, 'La sexta ganó el clásico del barrio y quedó segunda en la tabla.'),
  (1, current_date - 20, 'Arrancó la inscripción para la escuelita de fútbol de verano.'),
  (2, current_date - 9, 'Jornada de pintura del salón con las familias.'),
  (3, current_date - 3, 'Se colocaron los arcos nuevos en la cancha auxiliar.');

-- Usuarios de ejemplo. La clave se carga al iniciar la demo (ver lib/db.ts).
-- Deportistas independientes (personas inventadas para la demo)
insert into clubes (id, slug, nombre, barrio, ciudad, historia, conduccion, actividades, alias, titular, cuit,
  tipo, disciplina, aval_entidad, aval_contacto, identidad_verificada) values
  (4, 'abril-choque', 'Abril Choque', '', 'Palpalá',
   'Tengo 22 años y corro en mountain bike desde los 14. Entreno en los cerros de Palpalá antes de ir a trabajar. (Deportista de ejemplo, inventada para la demo.)',
   'Me entrena Sergio Llanos, de la escuela de ciclismo del barrio. (Nombre de ejemplo.)',
   'Campeona provincial 2025 en cross country. Este año clasifiqué al Campeonato Argentino. (Datos de ejemplo.)',
   'abril.choque.demo', 'Abril Choque (ejemplo)', '27-00000000-0',
   'deportista', 'Ciclismo de montaña', 'Asociación Jujeña de Ciclismo (ejemplo)', 'Secretaría de la asociación, 388 000 0000', true),
  (5, 'sosa-y-farfan', 'Brisa Sosa y Milagros Farfán', '', 'San Salvador de Jujuy',
   'Jugamos juntas al beach vóley desde el secundario. (Pareja de ejemplo, inventada para la demo.)',
   '', '', '', '', '',
   'pareja', 'Beach vóley', '', '', false);

insert into miembros (id, email, nombre, rol, club_id) values
  (1, 'equipo@clubmas.demo', 'Equipo Club +', 'admin', null),
  (2, 'gorriti@clubmas.demo', 'Daniel Tolaba', 'club', 1),
  (3, 'rosa@clubmas.demo', 'Rosa Vilte', 'club', 1),
  (4, 'ceibo@clubmas.demo', 'Elena Cruz', 'club', 2),
  (5, 'lapachos@clubmas.demo', 'Luis Gutiérrez', 'club', 3),
  (6, 'deportista@clubmas.demo', 'Abril Choque', 'club', 4);

insert into proyectos (id, slug, club_id, titulo, necesidad, descripcion, escena, estado, creado_por, creado_el, publicado_el) values
  (1, 'luces-gorriti', 1, 'Luces para la cancha de inferiores', 'prender las luces',
   'En invierno oscurece a las seis y los chicos entrenan casi a ciegas. Con esta etapa se compran los postes y el cableado; con la siguiente, los reflectores. Van a poder entrenar de noche las seis categorías de inferiores.',
   'luces', 'publicado', 2, now() - interval '14 days', now() - interval '12 days'),
  (2, 'indumentaria-el-ceibo', 2, 'Indumentaria para las inferiores', 'vestir a las inferiores',
   'Hoy las categorías comparten camisetas y varias ya no se pueden usar. Con esta etapa se compran las camisetas para los 120 chicos; después siguen los shorts y las medias.',
   'camisetas', 'publicado', 4, now() - interval '8 days', now() - interval '6 days'),
  (3, 'arcos-los-lapachos', 3, 'Arcos y redes para la cancha auxiliar', 'poner las redes',
   'La cancha auxiliar no tenía arcos reglamentarios. Con la primera etapa ya se compraron y colocaron. Ahora faltan las redes y la pintura de las líneas.',
   'arco', 'publicado', 5, now() - interval '60 days', now() - interval '58 days');

insert into proyectos (id, slug, club_id, titulo, necesidad, descripcion, escena, estado, creado_por, creado_el, publicado_el,
  competencia, competencia_fecha, competencia_lugar) values
  (4, 'viaje-abril-choque', 4, 'Viaje al Campeonato Argentino', 'llegar al Argentino',
   'Clasifiqué al Campeonato Argentino de cross country y no llego con los gastos. Con esta etapa pago los pasajes y la inscripción; con la siguiente, el alojamiento y los repuestos de la bici.',
   'generica', 'publicado', 6, now() - interval '9 days', now() - interval '7 days',
   'Campeonato Argentino de Cross Country', current_date + 30, 'San Juan');

insert into etapas (id, proyecto_id, numero, titulo, presupuesto, meta, arrastre, estado, abierta_el, fecha_limite) values
  (7, 4, 1, 'Pasajes e inscripción', 250000, 295000, 0, 'en_curso', now() - interval '7 days', current_date + 23),
  (8, 4, 2, 'Alojamiento y repuestos', 150000, 177000, 0, 'pendiente', null, null),
  (1, 1, 1, 'Postes y cableado', 500000, 590000, 0, 'en_curso', now() - interval '12 days', current_date + 18),
  (2, 1, 2, 'Reflectores', 400000, 472000, 0, 'pendiente', null, null),
  (3, 2, 1, 'Camisetas', 300000, 354000, 0, 'en_curso', now() - interval '6 days', current_date + 24),
  (4, 2, 2, 'Shorts y medias', 200000, 236000, 0, 'pendiente', null, null),
  (5, 3, 1, 'Arcos', 300000, 354000, 0, 'rendida', now() - interval '58 days', current_date - 28),
  (6, 3, 2, 'Redes y pintura de líneas', 200000, 236000, 20000, 'en_curso', now() - interval '10 days', current_date + 20);

-- Aportes confirmados, generados con nombres y montos que se repiten en ciclo.
insert into aportes (etapa_id, monto, nombre, apellido, dni, email, anonimo, medio, estado, creado_el, confirmado_el)
select e.etapa_id,
  (array[2000, 5000, 10000, 5000, 20000, 2000, 5000, 10000])[1 + (n % 8)],
  (array['Marta', 'Carlos', 'Lucía', 'Jorge', 'Silvia', 'Raúl', 'Analía', 'Pablo', 'Graciela', 'Diego', 'Noelia'])[1 + (n % 11)],
  (array['Mamaní', 'Quispe', 'Flores', 'Cruz', 'Vilte', 'Tolaba', 'Cari', 'Gutiérrez', 'Zerpa'])[1 + ((n + e.etapa_id) % 9)],
  (20000000 + n * 137911 + e.etapa_id * 1000)::text,
  'aportante' || n || '@ejemplo.demo',
  n % 9 = 4,
  (array['mercadopago', 'mercadopago', 'mercadopago', 'transferencia', 'mercadopago', 'efectivo'])[1 + (n % 6)],
  'confirmado',
  now() - (n * e.paso) * interval '1 hour',
  now() - (n * e.paso) * interval '1 hour'
from (values (1, 55, 5), (3, 12, 11), (5, 44, 14), (6, 5, 40), (7, 21, 7)) as e(etapa_id, cantidad, paso),
  generate_series(1, 55) as n
where n <= e.cantidad;

-- Etapa 1 de Los Lapachos cerró: sus aportes son anteriores a la etapa 2.
update aportes set creado_el = creado_el - interval '30 days', confirmado_el = confirmado_el - interval '30 days'
where etapa_id = 5;

-- Empresas que aportaron con agradecimiento
insert into aportes (etapa_id, monto, nombre, apellido, dni, email, aportante, medio, estado, cargado_por, resuelto_por, creado_el, confirmado_el) values
  (1, 50000, 'Ferretería Don Lucho', '', '', 'ferreteria@ejemplo.demo', 'empresa', 'transferencia', 'confirmado', 2, 2, now() - interval '5 days', now() - interval '5 days'),
  (5, 30000, 'Panadería La Esquina', '', '', 'panaderia@ejemplo.demo', 'empresa', 'transferencia', 'confirmado', 5, 5, now() - interval '40 days', now() - interval '40 days');

-- Transferencias que esperan la confirmación del club (se ven en el panel)
insert into aportes (etapa_id, monto, nombre, apellido, dni, email, medio, estado, creado_el) values
  (1, 20000, 'Verónica', 'Zerpa', '28411902', 'veronica@ejemplo.demo', 'transferencia', 'pendiente', now() - interval '3 hours'),
  (1, 5000, 'Matías', 'Cari', '35120774', 'matias@ejemplo.demo', 'transferencia', 'pendiente', now() - interval '50 minutes'),
  (3, 10000, 'Julieta', 'Flores', '31877045', 'julieta@ejemplo.demo', 'transferencia', 'pendiente', now() - interval '2 hours');

-- Rendición aprobada de la etapa 1 de Los Lapachos.
-- recaudado 365.000, comisión de Club + 36.500, gastado 308.500, sobrante 20.000
insert into rendiciones (etapa_id, proveedor, monto_gastado, fecha_compra, texto, recaudado, sobrante, estado, enviada_por, enviada_el, revisada_el)
select 5, 'Herrería y Deportes del Norte (ejemplo)', 308500, current_date - 20,
  'Se compraron dos arcos reglamentarios de caño con sus anclajes. Los colocamos un sábado entre padres y jugadores. Sobró un poco de plata, que pasó a la etapa de las redes.',
  (select sum(monto) from aportes where etapa_id = 5 and estado = 'confirmado'),
  20000, 'aprobada', 5, now() - interval '14 days', now() - interval '11 days';

-- Deja los contadores de id después de los valores cargados a mano
select setval(pg_get_serial_sequence('ligas', 'id'), (select max(id) from ligas));
select setval(pg_get_serial_sequence('clubes', 'id'), (select max(id) from clubes));
select setval(pg_get_serial_sequence('miembros', 'id'), (select max(id) from miembros));
select setval(pg_get_serial_sequence('proyectos', 'id'), (select max(id) from proyectos));
select setval(pg_get_serial_sequence('etapas', 'id'), (select max(id) from etapas));

-- Propuestas de empresas de ejemplo: una igualación y un patrocinio ya acordados, y una propuesta nueva
insert into propuestas_empresa (proyecto_id, tipo, monto, nombre_visible, razon_social, cuit, contacto, email, telefono, estado, creado_el, acordada_el)
select p.id, v.tipo, v.monto, v.nombre_visible, v.razon_social, v.cuit, v.contacto, v.email, v.telefono, v.estado,
  now() - v.hace, case when v.estado = 'acordada' then now() - v.hace + interval '1 day' end
from (values
  ('luces-gorriti', 'igualacion', 150000, 'Ferretería El Tornillo', 'El Tornillo SRL', '30-70000001-4', 'Hugo Benítez', 'hugo@eltornillo.demo', '388 400-0001', 'acordada', interval '3 days'),
  ('indumentaria-el-ceibo', 'patrocinio', 250000, 'Panadería La Espiga', 'La Espiga SAS', '30-70000002-2', 'Marta Tolaba', 'marta@laespiga.demo', '388 400-0002', 'acordada', interval '9 days'),
  ('arcos-los-lapachos', 'aporte', 50000, 'Corralón Norte', 'Corralón Norte SA', '30-70000003-0', 'Ana Ríos', 'ana@corralonnorte.demo', '388 400-0003', 'nueva', interval '5 hours')
) as v(slug, tipo, monto, nombre_visible, razon_social, cuit, contacto, email, telefono, estado, hace)
join proyectos p on p.slug = v.slug;

-- Club + Socios: beneficios de ejemplo (comercios y montos inventados)
insert into beneficios (club_id, ofrece, titulo, detalle, nivel_minimo, vence) values
  (1, (select nombre from clubes where id = 1), '2x1 en la entrada general', 'En los partidos de local del torneo. Mostrá tu credencial en la boletería.', 1, null),
  (null, 'Ferretería Don Lucho', '10% de descuento en efectivo', 'En toda la ferretería, de lunes a sábado. No se suma a otras promociones.', 1, current_date + 90),
  (null, 'Panadería La Esquina', 'Una docena de facturas a mitad de precio', 'Los domingos a la mañana, una por credencial.', 2, null),
  (2, (select nombre from clubes where id = 2), 'Cuota de la escuelita bonificada el primer mes', 'Para una inscripción nueva en cualquier categoría.', 3, null);
