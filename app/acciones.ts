"use server";

import { redirect } from "next/navigation";
import {
  MAXIMO_FOTOS_CLUB,
  actualizarClub,
  agregarFotoClub,
  agregarNota,
  aportePorId,
  fotosDeClub,
  quitarFotoClub,
  aprobarRendicion,
  confirmarAporte,
  crearAporte,
  darDeBaja,
  crearProyecto,
  devolverProyecto,
  enviarRendicion,
  guardarArchivo,
  marcarPendiente,
  proyectoPorSlug,
  proyectosDeClub,
  publicarProyecto,
  rechazarAporte,
  etapasDeProyecto,
  ESTADOS_PROPUESTA,
  cambiarEscudo,
  clubPorId,
  TIPOS_PROPUESTA,
  cambiarEstadoPropuesta,
  crearClub,
  crearLiga,
  crearPropuesta,
  crearUsuarioClub,
  definirClave,
  faltaParaPublicar,
  demasiadosIntentos,
  demasiadasPropuestas,
  MAXIMO_IMAGENES_PROYECTO,
  agregarImagenProyecto,
  guardarDetalleProyecto,
  imagenesDeProyecto,
  proyectoPorId,
  quitarImagenProyecto,
} from "@/lib/datos";
import { enviarCorreo } from "@/lib/correo";
import * as plantillas from "@/lib/plantillas";
import { avisarClub, avisarEquipo } from "@/lib/avisos";
import { calcularSobrante } from "@/lib/datos";
import { firmaValida, hashClave } from "@/lib/claves";
import { activacionValida, enlaceActivacion, enlaceRecuperacion, recuperacionValida } from "@/lib/invitaciones";
import { avisarDevolucion, cambiarClave, claveActual, devolverRendicion, miembroParaRecuperar, registrar } from "@/lib/control";
import { DIAS_MINIMOS_A_COMPETENCIA, esDeportista, MODO_DEMO, MONTO_MAXIMO, MONTO_MINIMO, TIPOS_ENTIDAD } from "@/lib/config";
import type { TipoEntidad } from "@/lib/config";
import { pesos } from "@/lib/formato";
import { crearPreferencia, desconectarCuenta, modoDePago } from "@/lib/mercadopago";
import { abrirSesion, exigirAdmin, exigirClub, ingresar, miembroActual, salir } from "@/lib/sesion";
import { reiniciarDatos, sqlUno } from "@/lib/db";
import { anotarIntento, frenado, olvidarIntentos, visitante, visitanteFrenado } from "@/lib/frenos";
import {
  abrirSesionSocio,
  activarBeneficio,
  cerrarSesionSocio,
  crearBeneficio,
  enlaceSocio,
  socioPorEmail,
  resolverBeneficio,
} from "@/lib/socios";
import { ESCENAS } from "@/components/escenas";
import { actualizarConsulta, crearConsulta, demasiadasConsultas, ESTADOS_CONSULTA, NECESIDADES, TIPOS_CONSULTA } from "@/lib/servicios";

export interface Estado {
  error?: string;
  ok?: string;
}

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();
const entero = (valor: string) => Number(valor.replace(/[^\d]/g, "")) || 0;

/** Si el campo trampa vino completo, lo llenó un robot. */
const esRobot = (f: FormData) => texto(f, "sitio_web") !== "";
const RECHAZO_ROBOT = { error: "No pudimos procesar el envío. Recargá la página y probá de nuevo." };
const RECHAZO_FRENO = { error: "Recibimos muchos envíos seguidos desde tu conexión. Esperá un rato y probá de nuevo." };

// ───────────────────────── Aportar (sitio público) ─────────────────────────

export async function iniciarAporte(_: Estado, f: FormData): Promise<Estado> {
  if (esRobot(f)) return RECHAZO_ROBOT;
  const proyecto = await proyectoPorSlug(texto(f, "slug"));
  if (!proyecto || !proyecto.abierta) return { error: "Este proyecto no está recibiendo aportes en este momento." };

  const monto = entero(texto(f, "otro")) || entero(texto(f, "monto"));
  const nombre = texto(f, "nombre");
  const apellido = texto(f, "apellido");
  const dni = texto(f, "dni").replace(/\D/g, "");
  const email = texto(f, "email");
  const medio = texto(f, "medio") === "transferencia" ? "transferencia" : "mercadopago";

  if (monto < MONTO_MINIMO) return { error: `El aporte mínimo es de ${pesos(MONTO_MINIMO)}.` };
  if (monto > MONTO_MAXIMO) return { error: `Para aportes de más de ${pesos(MONTO_MAXIMO)} escribinos.` };
  if (!nombre || !apellido) return { error: "Completá tu nombre y apellido." };
  if (dni.length < 7 || dni.length > 8) return { error: "Revisá el DNI: tiene que tener 7 u 8 números." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Revisá el correo electrónico." };
  if (await demasiadosIntentos(email, dni))
    return { error: "Hiciste varios intentos seguidos sin terminar el pago. Esperá un rato y probá de nuevo, o escribinos." };
  if (await visitanteFrenado("aporte", 20)) return RECHAZO_FRENO;

  const pago = await modoDePago(proyecto.clubId);
  if (medio === "mercadopago" && pago === "ninguno")
    return { error: "Este proyecto recibe aportes por transferencia. Elegí esa opción." };

  const id = await crearAporte({
    etapaId: proyecto.etapaAportesId,
    monto,
    nombre: nombre.slice(0, 60),
    apellido: apellido.slice(0, 60),
    dni,
    email: email.slice(0, 120),
    anonimo: f.get("anonimo") === "on",
    medio,
  });

  if (medio === "transferencia") redirect(`/aportes/${id}/transferencia`);

  let destino = `/pago-simulado/${id}`;
  if (pago === "mercadopago") {
    try {
      destino = await crearPreferencia({
        aporteId: id,
        clubId: proyecto.clubId,
        monto,
        titulo: `Aporte a ${proyecto.titulo} · ${proyecto.clubNombre}`,
        email,
        nombre,
        apellido,
      });
    } catch (error) {
      console.error(error);
      return { error: "No pudimos abrir Mercado Pago. Probá de nuevo en un momento o elegí transferencia." };
    }
  }
  redirect(destino);
}

export async function enviarComprobante(_: Estado, f: FormData): Promise<Estado> {
  if (esRobot(f)) return RECHAZO_ROBOT;
  const aporte = await aportePorId(texto(f, "id"));
  if (!aporte || aporte.medio !== "transferencia") return { error: "No encontramos este aporte." };
  if (aporte.estado === "iniciado") {
    if (await visitanteFrenado("comprobante", 10)) return RECHAZO_FRENO;
    let comprobanteId: string | null;
    try {
      comprobanteId = await guardarArchivo(f.get("comprobante"), false);
    } catch (error) {
      return { error: (error as Error).message };
    }
    if (!comprobanteId) return { error: "Subí una foto o un PDF del comprobante." };
    await marcarPendiente(aporte.id, comprobanteId);
  }
  redirect(`/aportes/${aporte.id}/pendiente`);
}

/** La entidad desconecta su cuenta de Mercado Pago: desde ese momento recibe solo transferencias. */
export async function desconectarMercadoPago() {
  const m = await exigirClub();
  await desconectarCuenta(m.clubId);
  await registrar(m, "Desconectó la cuenta de Mercado Pago de la entidad", m.clubNombre);
  redirect("/panel/club?mp=desconectada#mercadopago");
}

/** Pantalla de pago simulado: solo existe cuando no hay credenciales de Mercado Pago. */
export async function pagoSimulado(f: FormData) {
  const aporte = await aportePorId(texto(f, "id"));
  if (!aporte || aporte.medio !== "mercadopago") redirect("/");
  if ((await modoDePago(aporte.clubId)) !== "simulado") redirect("/");
  if (texto(f, "resultado") !== "aprobado") redirect(`/proyectos/${aporte.proyectoSlug}/aportar?monto=${aporte.monto}`);
  await confirmarAporte(aporte.id, { mpPagoId: "simulado" });
  redirect(`/aportes/${aporte.id}/gracias`);
}

// ───────────────────────── Baja de correos ─────────────────────────

/** La persona confirma que no quiere más avisos. Recién acá se anota la baja: abrir el enlace no alcanza. */
export async function confirmarBaja(f: FormData) {
  const c = texto(f, "c").toLowerCase();
  const firma = texto(f, "f");
  if (c && firmaValida("baja:" + c, firma)) {
    await darDeBaja(c);
    redirect(`/baja?c=${encodeURIComponent(c)}&f=${firma}&listo=1`);
  }
  redirect("/baja");
}

// ───────────────────────── Sesión ─────────────────────────

export async function accionIngresar(_: Estado, f: FormData): Promise<Estado> {
  // Después de varios intentos fallidos se frena un rato, por cuenta y por visitante, aunque la clave sea la buena.
  const email = texto(f, "email").toLowerCase().slice(0, 120);
  const quien = await visitante();
  if ((await frenado("ingreso", email, 8, 15)) || (await frenado("ingreso-visitante", quien, 30, 15)))
    return { error: "Hubo demasiados intentos seguidos. Esperá 15 minutos y probá de nuevo, o usá \"Olvidé mi clave\"." };
  const m = await ingresar(email, texto(f, "clave"));
  if (!m) {
    await anotarIntento("ingreso", email);
    await anotarIntento("ingreso-visitante", quien);
    return { error: "El correo o la clave no coinciden." };
  }
  await olvidarIntentos("ingreso", email);
  redirect(m.rol === "admin" ? "/admin" : "/panel");
}

/** Acceso rápido de la demo: entra como un usuario de ejemplo sin escribir la clave. */
export async function ingresarDemo(f: FormData) {
  if (!MODO_DEMO) redirect("/ingresar");
  // Solo los usuarios de ejemplo: una cuenta real nunca se abre sin su clave, ni siquiera en la demo.
  const email = texto(f, "email").toLowerCase();
  if (!email.endsWith("@clubmas.demo")) redirect("/ingresar");
  const m = await sqlUno<{ id: number; rol: string }>("select id, rol from miembros where email = $1 and activo", [email]);
  if (!m) redirect("/ingresar");
  await abrirSesion(m.id);
  redirect(m.rol === "admin" ? "/admin" : "/panel");
}

export async function accionSalir() {
  await salir();
  redirect("/");
}

// ───────────────────────── Panel del club ─────────────────────────

async function aporteDelClub(id: string, clubId: number) {
  const aporte = await aportePorId(id);
  return aporte && aporte.clubId === clubId ? aporte : null;
}

export async function confirmarTransferencia(f: FormData) {
  const m = await exigirClub();
  const aporte = await aporteDelClub(texto(f, "id"), m.clubId);
  if (aporte) await confirmarAporte(aporte.id, { miembroId: m.id });
  redirect("/panel/aportes");
}

export async function rechazarTransferencia(f: FormData) {
  const m = await exigirClub();
  const aporte = await aporteDelClub(texto(f, "id"), m.clubId);
  if (aporte) await rechazarAporte(aporte.id, m.id, texto(f, "motivo").slice(0, 200));
  redirect("/panel/aportes");
}

export async function cargarAporteManual(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  const proyecto = (await proyectosDeClub(m.clubId)).find((p) => p.id === Number(texto(f, "proyecto")));
  if (!proyecto || proyecto.estado !== "publicado" || (proyecto.etapaEstado !== "en_curso" && !proyecto.adelanta))
    return { error: "No hay una etapa en curso para cargar aportes." };
  const monto = entero(texto(f, "monto"));
  const nombre = texto(f, "nombre");
  if (monto < MONTO_MINIMO) return { error: `El aporte mínimo es de ${pesos(MONTO_MINIMO)}.` };
  if (monto > MONTO_MAXIMO) return { error: "Revisá el monto." };
  if (!nombre) return { error: "Completá el nombre de quien aportó." };
  const empresa = f.get("empresa") === "on";

  let comprobanteId: string | null;
  try {
    comprobanteId = await guardarArchivo(f.get("comprobante"), false);
  } catch (error) {
    return { error: (error as Error).message };
  }
  const id = await crearAporte({
    etapaId: proyecto.etapaAportesId,
    monto,
    nombre: nombre.slice(0, 60),
    apellido: empresa ? "" : texto(f, "apellido").slice(0, 60),
    dni: texto(f, "dni").replace(/\D/g, ""),
    email: texto(f, "email").slice(0, 120),
    anonimo: f.get("anonimo") === "on",
    medio: texto(f, "medio") === "transferencia" ? "transferencia" : "efectivo",
    aportante: empresa ? "empresa" : "persona",
  });
  await sqlUno("update aportes set cargado_por = $2, comprobante_id = $3 where id = $1 returning id", [
    id,
    m.id,
    comprobanteId,
  ]);
  await confirmarAporte(id, { miembroId: m.id });
  redirect("/panel/aportes");
}

export async function enviarProyecto(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  const titulo = texto(f, "titulo");
  const necesidad = texto(f, "necesidad").replace(/\.$/, "");
  const descripcion = texto(f, "descripcion");
  const titulos = f.getAll("etapa_titulo").map(String);
  const presupuestos = f.getAll("etapa_presupuesto").map((x) => entero(String(x)));
  const etapas = titulos
    .map((t, i) => ({ titulo: t.trim(), presupuesto: presupuestos[i] ?? 0 }))
    .filter((e) => e.titulo || e.presupuesto);

  if (!titulo) return { error: "Poné un nombre para el proyecto." };
  if (!necesidad) return { error: 'Completá la frase "La plata es para...".' };
  if (!etapas.length) return { error: "Cargá al menos una etapa." };
  if (etapas.some((e) => !e.titulo || e.presupuesto < 10000))
    return { error: "Cada etapa necesita qué se compra y un presupuesto de al menos $10.000." };

  // Un deportista junta para una competencia concreta: hace falta saber cuál y cuándo.
  const entidad = await clubPorId(m.clubId);
  const competencia = texto(f, "competencia").slice(0, 100);
  const competenciaFecha = texto(f, "competencia_fecha");
  if (entidad && esDeportista(entidad.tipo)) {
    if (!competencia) return { error: "Contá para qué competencia es la plata." };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(competenciaFecha)) return { error: "Completá la fecha de la competencia." };
    const dias = Math.round((new Date(competenciaFecha).getTime() - Date.now()) / 86400000);
    if (dias < DIAS_MINIMOS_A_COMPETENCIA)
      return { error: `La competencia tiene que ser al menos dentro de ${DIAS_MINIMOS_A_COMPETENCIA} días, para que haya tiempo de juntar.` };
  }

  await crearProyecto(m.clubId, m.id, {
    competencia: entidad && esDeportista(entidad.tipo) ? competencia : "",
    competenciaFecha: entidad && esDeportista(entidad.tipo) ? competenciaFecha : null,
    competenciaLugar: entidad && esDeportista(entidad.tipo) ? texto(f, "competencia_lugar").slice(0, 80) : "",
    titulo: titulo.slice(0, 80),
    necesidad: necesidad.slice(0, 50),
    descripcion: descripcion.slice(0, 600),
    detalle: texto(f, "detalle").slice(0, 4000),
    beneficia: texto(f, "beneficia").slice(0, 600),
    etapas: etapas.slice(0, 6),
  });
  redirect("/panel/proyecto?enviado=1");
}

export async function accionEnviarRendicion(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  const proyecto = (await proyectosDeClub(m.clubId)).find((p) => p.id === Number(texto(f, "proyecto")));
  if (!proyecto) return { error: "No encontramos el proyecto." };
  const etapa = (await etapasDeProyecto(proyecto.id)).find((e) => e.id === Number(texto(f, "etapa")));
  if (!etapa || etapa.rendicion === "aprobada") return { error: "Esta etapa no se puede rendir." };
  const lista =
    etapa.id === proyecto.etapaId &&
    (etapa.estado === "completa" || (etapa.estado === "en_curso" && (proyecto.vencida || proyecto.estado === "cancelado")));
  if (!lista) return { error: "La etapa todavía está juntando plata. Se rinde cuando llega a la meta o vence el plazo." };

  const proveedor = texto(f, "proveedor");
  const montoGastado = entero(texto(f, "monto"));
  const fechaCompra = texto(f, "fecha");
  if (!proveedor) return { error: "Completá el proveedor." };
  if (montoGastado <= 0) return { error: "Completá el monto gastado." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaCompra)) return { error: "Completá la fecha de compra." };
  // Sin etapa siguiente, lo que sobra queda en el club: tiene que decir en qué lo va a usar.
  const hayOtra = proyecto.estado !== "cancelado" && etapa.numero < proyecto.etapasTotal;
  const destinoSobrante = texto(f, "destino").slice(0, 300);
  if (!hayOtra && calcularSobrante(etapa.recaudado, montoGastado, etapa.arrastre) > 0 && !destinoSobrante)
    return { error: "Va a sobrar plata y no hay otra etapa: contá en qué la va a usar el club." };

  try {
    await enviarRendicion(etapa.id, m.id, {
      proveedor: proveedor.slice(0, 120),
      montoGastado,
      fechaCompra,
      texto: texto(f, "texto").slice(0, 600),
      facturaId: await guardarArchivo(f.get("factura"), false),
      fotoAntesId: await guardarArchivo(f.get("foto_antes"), true),
      fotoDespuesId: await guardarArchivo(f.get("foto_despues"), true),
      destinoSobrante: hayOtra ? "" : destinoSobrante,
    });
  } catch (error) {
    return { error: (error as Error).message };
  }
  redirect("/panel/rendir?enviada=1");
}

/** Lee del formulario el perfil público de una entidad (lo usan el panel del club y el de Club +). */
async function leerPerfil(f: FormData) {
  const color = texto(f, "color").toLowerCase();
  const usuario = (campo: string) => texto(f, campo).replace(/^https?:\/\/(www\.)?(instagram|facebook)\.com\//i, "").replace(/^@/, "").replace(/[^\w.\-]/g, "").slice(0, 60);
  return {
    barrio: texto(f, "barrio").slice(0, 60),
    ciudad: texto(f, "ciudad").slice(0, 60),
    historia: texto(f, "historia").slice(0, 1500),
    conduccion: texto(f, "conduccion").slice(0, 400),
    actividades: texto(f, "actividades").slice(0, 600),
    lema: texto(f, "lema").slice(0, 80),
    color: f.get("usar_color") && /^#[0-9a-f]{6}$/.test(color) ? color : "",
    objetivos: texto(f, "objetivos").slice(0, 800),
    ofrece: texto(f, "ofrece").slice(0, 800),
    fundacion: texto(f, "fundacion").replace(/[^\d]/g, "").slice(0, 4),
    instagram: usuario("instagram"),
    facebook: usuario("facebook"),
    escudoId: await guardarArchivo(f.get("escudo"), true, true),
    portadaId: await guardarArchivo(f.get("portada"), true, true),
    quitarPortada: Boolean(f.get("quitar_portada")),
  };
}

/** El club edita su perfil: escudo, portada, color y textos de su sección. */
export async function guardarClub(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  try {
    await actualizarClub(m.clubId, await leerPerfil(f));
  } catch (error) {
    return { error: (error as Error).message };
  }
  redirect("/panel/club?guardado=1");
}

/** Club + edita el perfil público de una entidad. */
export async function adminGuardarPerfil(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const club = await clubPorId(Number(texto(f, "club")));
  if (!club) return { error: "No encontramos la entidad." };
  try {
    await actualizarClub(club.id, await leerPerfil(f));
  } catch (error) {
    return { error: (error as Error).message };
  }
  await registrar(m, "Editó el perfil público de una entidad", club.nombre);
  redirect(`/admin/clubes/${club.id}?ok=perfil`);
}

// ───────────────────────── Detalle e imágenes del proyecto ─────────────────────────

/** Proyecto que puede editar quien está en sesión: cualquiera si es de Club +, los propios si es del club. */
async function proyectoEditable(id: number) {
  const m = await miembroActual();
  if (!m) redirect("/ingresar");
  const p = await proyectoPorId(id);
  if (!p || (m.rol !== "admin" && p.clubId !== m.clubId)) return null;
  return { p, m, volver: m.rol === "admin" ? `/admin/proyectos/${p.id}` : `/panel/proyecto/${p.id}` };
}

export async function guardarDetalle(_: Estado, f: FormData): Promise<Estado> {
  const e = await proyectoEditable(Number(texto(f, "proyecto")));
  if (!e) return { error: "No encontramos el proyecto." };
  await guardarDetalleProyecto(e.p.id, texto(f, "detalle").slice(0, 4000), texto(f, "beneficia").slice(0, 600));
  if (e.m.rol === "admin") await registrar(e.m, "Editó el detalle de un proyecto", e.p.titulo);
  redirect(`${e.volver}?ok=detalle`);
}

export async function subirImagenProyecto(_: Estado, f: FormData): Promise<Estado> {
  const e = await proyectoEditable(Number(texto(f, "proyecto")));
  if (!e) return { error: "No encontramos el proyecto." };
  if ((await imagenesDeProyecto(e.p.id)).length >= MAXIMO_IMAGENES_PROYECTO)
    return { error: `Cada proyecto puede tener hasta ${MAXIMO_IMAGENES_PROYECTO} imágenes. Quitá una para sumar otra.` };
  let archivoId: string | null;
  try {
    archivoId = await guardarArchivo(f.get("imagen"), true, true);
  } catch (error) {
    return { error: (error as Error).message };
  }
  if (!archivoId) return { error: "Elegí una imagen." };
  await agregarImagenProyecto(e.p.id, archivoId, texto(f, "tipo") === "plano" ? "plano" : "foto", texto(f, "pie").slice(0, 100));
  redirect(`${e.volver}?ok=imagen`);
}

export async function quitarImagen(f: FormData) {
  const e = await proyectoEditable(Number(texto(f, "proyecto")));
  if (!e) return;
  await quitarImagenProyecto(e.p.id, Number(texto(f, "id")));
  redirect(`${e.volver}?ok=quitada`);
}

export async function subirFotoClub(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  if ((await fotosDeClub(m.clubId)).length >= MAXIMO_FOTOS_CLUB)
    return { error: `Podés tener hasta ${MAXIMO_FOTOS_CLUB} fotos. Quitá una para sumar otra.` };
  let archivoId: string | null;
  try {
    archivoId = await guardarArchivo(f.get("foto"), true, true);
  } catch (error) {
    return { error: (error as Error).message };
  }
  if (!archivoId) return { error: "Elegí una foto." };
  await agregarFotoClub(m.clubId, archivoId, texto(f, "pie").slice(0, 80));
  redirect("/panel/club");
}

export async function quitarFoto(f: FormData) {
  const m = await exigirClub();
  await quitarFotoClub(m.clubId, Number(texto(f, "id")));
  redirect("/panel/club");
}

export async function publicarNota(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  const nota = texto(f, "nota");
  if (!nota) return { error: "Escribí la nota." };
  await agregarNota(m.clubId, nota.slice(0, 200));
  redirect("/panel/club");
}

// ───────────────────────── Panel de Club + ─────────────────────────

export async function accionPublicar(f: FormData) {
  const m = await exigirAdmin();
  const escena = texto(f, "escena");
  const bloqueo = await faltaParaPublicar(Number(texto(f, "id")));
  if (bloqueo) redirect(`/admin?bloqueo=${encodeURIComponent(bloqueo)}`);
  await publicarProyecto(Number(texto(f, "id")), escena in ESCENAS ? escena : "generica");
  await registrar(m, "Publicó un proyecto", texto(f, "titulo"));
  redirect("/admin");
}

export async function accionDevolver(f: FormData) {
  const m = await exigirAdmin();
  const id = Number(texto(f, "id"));
  const observaciones = texto(f, "observaciones").slice(0, 600);
  await devolverProyecto(id, observaciones);
  await avisarDevolucion(id, texto(f, "titulo"), observaciones);
  await registrar(m, "Devolvió un proyecto al club", `${texto(f, "titulo")}${observaciones ? `: ${observaciones}` : ""}`);
  redirect("/admin");
}

export async function accionAprobarRendicion(f: FormData) {
  const m = await exigirAdmin();
  await aprobarRendicion(Number(texto(f, "id")));
  await registrar(m, "Aprobó una rendición", texto(f, "titulo"));
  redirect("/admin");
}

export async function accionDevolverRendicion(f: FormData) {
  const m = await exigirAdmin();
  const observaciones = texto(f, "observaciones").slice(0, 600);
  if (!observaciones) redirect("/admin?falta=observaciones");
  const r = await devolverRendicion(Number(texto(f, "id")), observaciones);
  if (r) await registrar(m, "Pidió correcciones en una rendición", `${r.titulo}, etapa ${r.numero}: ${observaciones}`);
  redirect("/admin");
}

/** Olvidé mi clave: la respuesta es la misma exista o no la cuenta. */
export async function accionRecuperar(_: Estado, f: FormData): Promise<Estado> {
  const email = texto(f, "email").toLowerCase().slice(0, 120);
  if (!CORREO_VALIDO.test(email)) return { error: "Revisá el correo electrónico." };
  if (await visitanteFrenado("recuperar", 10)) return RECHAZO_FRENO;
  const m = await miembroParaRecuperar(email);
  if (m) {
    // Un solo correo cada dos minutos: nadie puede llenarle la casilla a otro apretando el botón.
    const correo = plantillas.claveNueva({ nombre: m.nombre, enlace: enlaceRecuperacion(m.id, m.clave_hash) });
    const reciente = await sqlUno(
      "select 1 as si from correos where para = $1 and asunto = $2 and creado_el > now() - interval '2 minutes'",
      [email, correo.asunto],
    );
    if (!reciente) await enviarCorreo(email, correo);
  }
  redirect("/recuperar?enviado=1");
}

export async function accionReiniciar() {
  await exigirAdmin();
  if (MODO_DEMO) await reiniciarDatos();
  redirect("/admin?reiniciado=1");
}

// ───────────────────────── Equipo de Club +: clubes y usuarios ─────────────────────────

const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function accionCrearLiga(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const nombre = texto(f, "nombre").slice(0, 80);
  if (nombre.length < 3) return { error: "Escribí el nombre de la liga." };
  await crearLiga(nombre, texto(f, "descripcion").slice(0, 300));
  redirect("/admin/clubes?ok=liga");
}

export async function accionCrearClub(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const nombre = texto(f, "nombre").slice(0, 80);
  if (nombre.length < 3) return { error: "Escribí el nombre de la entidad." };
  const tipo = texto(f, "tipo") || "club";
  if (esDeportista(tipo) && !texto(f, "disciplina")) return { error: "Escribí la disciplina del deportista." };
  await crearClub({
    nombre,
    ligaId: Number(texto(f, "liga")) || null,
    barrio: texto(f, "barrio").slice(0, 60),
    ciudad: texto(f, "ciudad").slice(0, 60),
    tipo: tipo in TIPOS_ENTIDAD ? (tipo as TipoEntidad) : "club",
    disciplina: texto(f, "disciplina").slice(0, 60),
  });
  redirect("/admin/clubes?ok=club");
}

export async function accionInvitar(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const clubId = Number(texto(f, "club"));
  const nombre = texto(f, "nombre").slice(0, 80);
  const email = texto(f, "email").toLowerCase().slice(0, 120);
  if (!clubId) return { error: "Elegí la entidad." };
  if (!nombre) return { error: "Escribí el nombre de la persona." };
  if (!CORREO_VALIDO.test(email)) return { error: "Revisá el correo electrónico." };
  const id = await crearUsuarioClub(clubId, nombre, email);
  if (!id) return { error: "Ya hay un usuario con ese correo." };
  const entidad = await clubPorId(clubId);
  await enviarCorreo(
    email,
    plantillas.invitacionEntidad({ nombre, entidad: entidad?.nombre ?? "tu entidad", enlace: enlaceActivacion(id) }),
  );
  redirect(`/admin/clubes?ok=usuario&u=${id}`);
}

/** La persona invitada elige su clave y entra al panel. */
export async function accionActivar(_: Estado, f: FormData): Promise<Estado> {
  const m = texto(f, "m");
  const clave = String(f.get("clave") ?? "");
  if (texto(f, "r")) {
    const actual = /^\d+$/.test(m) ? await claveActual(Number(m)) : null;
    if (!actual || !recuperacionValida(m, texto(f, "v"), texto(f, "f"), actual.clave_hash))
      return { error: "El enlace venció o ya se usó. Pedí uno nuevo desde Ingresar." };
    if (clave.length < 8) return { error: "La clave tiene que tener al menos 8 caracteres." };
    if (clave !== String(f.get("clave2") ?? "")) return { error: "Las dos claves no coinciden." };
    await cambiarClave(Number(m), hashClave(clave));
    // Con clave nueva, la cuenta deja de estar frenada por intentos fallidos.
    await sqlUno("delete from intentos where tipo = 'ingreso' and clave = (select email from miembros where id = $1) returning id", [Number(m)]);
    await abrirSesion(Number(m));
    redirect(actual.rol === "admin" ? "/admin" : "/panel");
  }
  if (!activacionValida(m, texto(f, "v"), texto(f, "f")))
    return { error: "El enlace venció o no es válido. Pedile uno nuevo al equipo de Club +." };
  if (clave.length < 8) return { error: "La clave tiene que tener al menos 8 caracteres." };
  if (clave !== String(f.get("clave2") ?? "")) return { error: "Las dos claves no coinciden." };
  if (!(await definirClave(Number(m), hashClave(clave))))
    return { error: "Esta cuenta ya tiene clave. Entrá desde Ingresar." };
  await abrirSesion(Number(m));
  redirect((await claveActual(Number(m)))?.rol === "admin" ? "/admin" : "/panel");
}

// ───────────────────────── Empresas ─────────────────────────

export async function enviarPropuesta(_: Estado, f: FormData): Promise<Estado> {
  if (esRobot(f)) return RECHAZO_ROBOT;
  const proyecto = await proyectoPorSlug(texto(f, "slug"));
  if (!proyecto) return { error: "No encontramos el proyecto." };
  const tipo = texto(f, "tipo");
  const monto = entero(texto(f, "monto"));
  const nombreVisible = texto(f, "nombre_visible").slice(0, 60);
  const contacto = texto(f, "contacto").slice(0, 80);
  const email = texto(f, "email").slice(0, 120);
  if (!(tipo in TIPOS_PROPUESTA)) return { error: "Elegí cómo quiere sumarse la empresa." };
  if (monto < 1000 || monto > 100_000_000) return { error: "Revisá el monto." };
  if (!nombreVisible) return { error: "Escribí el nombre de la empresa." };
  if (!contacto) return { error: "Decinos con quién hablar." };
  if (!CORREO_VALIDO.test(email)) return { error: "Revisá el correo electrónico." };
  if (await visitanteFrenado("propuesta", 6)) return RECHAZO_FRENO;
  if (await demasiadasPropuestas(proyecto.id, email))
    return { error: "Ya recibimos varias propuestas hoy. Si necesitás mandar otra, escribinos por correo." };
  await crearPropuesta(proyecto.id, {
    tipo,
    monto,
    nombre_visible: nombreVisible,
    razon_social: texto(f, "razon_social").slice(0, 100),
    cuit: texto(f, "cuit").slice(0, 13),
    contacto,
    email,
    telefono: texto(f, "telefono").slice(0, 30),
  });
  redirect(`/proyectos/${proyecto.slug}/empresas?enviada=1`);
}

export async function accionEstadoPropuesta(f: FormData) {
  await exigirAdmin();
  const estado = texto(f, "estado");
  if (estado in ESTADOS_PROPUESTA) await cambiarEstadoPropuesta(Number(texto(f, "id")), estado);
  redirect("/admin/empresas");
}

// ───────────────────────── Equipo de Club +: escudo y fotos de una entidad ─────────────────────────

export async function adminCambiarEscudo(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const club = await clubPorId(Number(texto(f, "club")));
  if (!club) return { error: "No encontramos la entidad." };
  let escudoId: string | null;
  try {
    escudoId = await guardarArchivo(f.get("escudo"), true, true);
  } catch (error) {
    return { error: (error as Error).message };
  }
  if (!escudoId) return { error: "Elegí la imagen del escudo." };
  await cambiarEscudo(club.id, escudoId);
  redirect(`/admin/clubes/${club.id}?ok=escudo`);
}

export async function adminSubirFoto(_: Estado, f: FormData): Promise<Estado> {
  await exigirAdmin();
  const club = await clubPorId(Number(texto(f, "club")));
  if (!club) return { error: "No encontramos la entidad." };
  if ((await fotosDeClub(club.id)).length >= MAXIMO_FOTOS_CLUB)
    return { error: `Cada entidad puede tener hasta ${MAXIMO_FOTOS_CLUB} fotos. Quitá una para sumar otra.` };
  let archivoId: string | null;
  try {
    archivoId = await guardarArchivo(f.get("foto"), true, true);
  } catch (error) {
    return { error: (error as Error).message };
  }
  if (!archivoId) return { error: "Elegí una foto." };
  await agregarFotoClub(club.id, archivoId, texto(f, "pie").slice(0, 80));
  redirect(`/admin/clubes/${club.id}?ok=foto`);
}

export async function adminQuitarFoto(f: FormData) {
  await exigirAdmin();
  const clubId = Number(texto(f, "club"));
  await quitarFotoClub(clubId, Number(texto(f, "id")));
  redirect(`/admin/clubes/${clubId}`);
}

// ───────────────────────── Club + Socios ─────────────────────────

/** La persona pide entrar con su correo. La respuesta es la misma tenga o no aportes, para no revelar quién aportó. */
export async function pedirAccesoSocio(_: Estado, f: FormData): Promise<Estado> {
  if (esRobot(f)) return RECHAZO_ROBOT;
  const email = texto(f, "email").toLowerCase().slice(0, 120);
  if (!CORREO_VALIDO.test(email)) return { error: "Revisá el correo electrónico." };
  if (await visitanteFrenado("socio", 12)) return RECHAZO_FRENO;
  const socioId = await socioPorEmail(email);

  // En la demo los correos de ejemplo no existen y puede no haber envío real: se entra directo.
  if (socioId && MODO_DEMO && (!process.env.RESEND_API_KEY || email.endsWith(".demo"))) {
    await abrirSesionSocio(socioId);
    redirect("/socios/credencial?demo=1");
  }
  if (socioId) {
    const asunto = plantillas.ASUNTO_ACCESO_SOCIO;
    const reciente = await sqlUno(
      "select 1 as si from correos where para = $1 and asunto = $2 and creado_el > now() - interval '2 minutes'",
      [email, asunto],
    );
    if (!reciente) await enviarCorreo(email, plantillas.accesoSocio({ enlace: enlaceSocio(socioId) }));
  }
  redirect("/socios?enviado=1");
}

export async function salirSocio() {
  await cerrarSesionSocio();
  redirect("/socios");
}

function datosBeneficio(f: FormData) {
  const titulo = texto(f, "titulo").slice(0, 80);
  const detalle = texto(f, "detalle").slice(0, 300);
  const nivelMinimo = Number(texto(f, "nivel")) || 1;
  const vence = texto(f, "vence");
  if (!titulo) return { error: "Escribí el beneficio en una frase." };
  if (![1, 2, 3].includes(nivelMinimo)) return { error: "Elegí para quién es." };
  if (vence && !/^\d{4}-\d{2}-\d{2}$/.test(vence)) return { error: "Revisá la fecha de vencimiento." };
  return { titulo, detalle, nivelMinimo, vence: vence || null };
}

/** El equipo de Club + carga un beneficio, de un club o de un comercio o empresa. */
export async function accionCrearBeneficio(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirAdmin();
  const d = datosBeneficio(f);
  if ("error" in d) return d;
  const club = texto(f, "club") ? await clubPorId(Number(texto(f, "club"))) : null;
  const ofrece = (club?.nombre ?? texto(f, "ofrece")).slice(0, 80);
  if (!ofrece) return { error: "Elegí la entidad o escribí el nombre del comercio que lo ofrece." };
  await crearBeneficio({ ...d, clubId: club?.id ?? null, ofrece, miembroId: m.id });
  redirect("/admin/socios");
}

/** El club carga un beneficio propio desde su panel. */
export async function accionBeneficioClub(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  const d = datosBeneficio(f);
  if ("error" in d) return d;
  await crearBeneficio({ ...d, clubId: m.clubId, ofrece: m.clubNombre, miembroId: m.id, pendiente: true });
  await avisarEquipo(plantillas.equipoBeneficio({ entidad: m.clubNombre, titulo: d.titulo }));
  redirect("/panel/beneficios?enviado=1");
}

export async function accionActivarBeneficio(f: FormData) {
  const m = await miembroDePanel();
  const id = Number(texto(f, "id"));
  const activo = texto(f, "activo") === "1";
  if (m.rol === "admin") await activarBeneficio(id, activo);
  else await activarBeneficio(id, activo, m.clubId);
  redirect(m.rol === "admin" ? "/admin/socios" : "/panel/beneficios");
}

/** Club + aprueba o rechaza un beneficio cargado por un club. */
export async function accionResolverBeneficio(f: FormData) {
  const m = await exigirAdmin();
  const aprobar = texto(f, "aprobar") === "1";
  const b = await resolverBeneficio(Number(texto(f, "id")), aprobar);
  if (b) {
    await registrar(m, aprobar ? "Aprobó un beneficio" : "Rechazó un beneficio", b.titulo);
    if (b.clubId) await avisarClub(b.clubId, plantillas.beneficioResuelto({ titulo: b.titulo, aprobado: aprobar }));
  }
  redirect("/admin/socios");
}

async function miembroDePanel() {
  const m = await miembroActual();
  if (!m) redirect("/ingresar");
  if (m.rol === "admin") return { rol: "admin" as const, clubId: 0 };
  if (!m.clubId) redirect("/ingresar");
  return { rol: "club" as const, clubId: m.clubId };
}

// ───────────────────────── Club + Servicios ─────────────────────────

/** Una entidad pide que la contacten para ordenar sus papeles y sus cuentas. */
export async function enviarConsultaServicio(_: Estado, f: FormData): Promise<Estado> {
  if (esRobot(f)) return RECHAZO_ROBOT;
  const entidad = texto(f, "entidad").slice(0, 100);
  const contacto = texto(f, "contacto").slice(0, 80);
  const email = texto(f, "email").slice(0, 120);
  const tipo = texto(f, "tipo");
  if (!entidad) return { error: "Escribí el nombre del club o la entidad." };
  if (!contacto) return { error: "Decinos con quién hablar." };
  if (!CORREO_VALIDO.test(email)) return { error: "Revisá el correo electrónico." };
  if (await visitanteFrenado("consulta", 6)) return RECHAZO_FRENO;
  if (await demasiadasConsultas(email)) return { error: "Ya recibimos tu consulta. Si necesitás sumar algo, respondé el correo que te mandemos." };
  await crearConsulta({
    entidad,
    tipo: tipo in TIPOS_CONSULTA ? tipo : "club",
    ciudad: texto(f, "ciudad").slice(0, 60),
    contacto,
    email,
    telefono: texto(f, "telefono").slice(0, 30),
    necesita: f.getAll("necesita").map(String).filter((n) => n in NECESIDADES).join(","),
    mensaje: texto(f, "mensaje").slice(0, 800),
  });
  redirect("/servicios?enviada=1#consulta");
}

export async function accionConsultaServicio(f: FormData) {
  const m = await exigirAdmin();
  const estado = texto(f, "estado");
  await actualizarConsulta(Number(texto(f, "id")), estado, texto(f, "nota").slice(0, 500));
  await registrar(m, "Actualizó una consulta de Club + Servicios", `${texto(f, "entidad")}: ${ESTADOS_CONSULTA[estado] ?? estado}`);
  redirect("/admin/servicios?ok=1");
}
