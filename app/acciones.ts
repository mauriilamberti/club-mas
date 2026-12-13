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
} from "@/lib/datos";
import { MODO_DEMO, MONTO_MAXIMO, MONTO_MINIMO } from "@/lib/config";
import { pesos } from "@/lib/formato";
import { crearPreferencia, mercadoPagoActivo } from "@/lib/mercadopago";
import { abrirSesion, exigirAdmin, exigirClub, ingresar, salir } from "@/lib/sesion";
import { reiniciarDatos, sqlUno } from "@/lib/db";
import { ESCENAS } from "@/components/escenas";

export interface Estado {
  error?: string;
  ok?: string;
}

const texto = (f: FormData, campo: string) => String(f.get(campo) ?? "").trim();
const entero = (valor: string) => Number(valor.replace(/[^\d]/g, "")) || 0;

// ───────────────────────── Aportar (sitio público) ─────────────────────────

export async function iniciarAporte(_: Estado, f: FormData): Promise<Estado> {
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

  const id = await crearAporte({
    etapaId: proyecto.etapaId,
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
  if (mercadoPagoActivo()) {
    try {
      destino = await crearPreferencia({
        aporteId: id,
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
  const aporte = await aportePorId(texto(f, "id"));
  if (!aporte || aporte.medio !== "transferencia") return { error: "No encontramos este aporte." };
  if (aporte.estado === "iniciado") {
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

/** Pantalla de pago simulado: solo existe cuando no hay credenciales de Mercado Pago. */
export async function pagoSimulado(f: FormData) {
  if (mercadoPagoActivo()) redirect("/");
  const aporte = await aportePorId(texto(f, "id"));
  if (!aporte || aporte.medio !== "mercadopago") redirect("/");
  if (texto(f, "resultado") !== "aprobado") redirect(`/proyectos/${aporte.proyectoSlug}/aportar?monto=${aporte.monto}`);
  await confirmarAporte(aporte.id, { mpPagoId: "simulado" });
  redirect(`/aportes/${aporte.id}/gracias`);
}

// ───────────────────────── Sesión ─────────────────────────

export async function accionIngresar(_: Estado, f: FormData): Promise<Estado> {
  const m = await ingresar(texto(f, "email"), texto(f, "clave"));
  if (!m) return { error: "El correo o la clave no coinciden." };
  redirect(m.rol === "admin" ? "/admin" : "/panel");
}

/** Acceso rápido de la demo: entra como un usuario de ejemplo sin escribir la clave. */
export async function ingresarDemo(f: FormData) {
  if (!MODO_DEMO) redirect("/ingresar");
  const m = await sqlUno<{ id: number; rol: string }>("select id, rol from miembros where email = $1", [
    texto(f, "email"),
  ]);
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
  if (aporte) await rechazarAporte(aporte.id, m.id);
  redirect("/panel/aportes");
}

export async function cargarAporteManual(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  const proyecto = (await proyectosDeClub(m.clubId)).find((p) => p.id === Number(texto(f, "proyecto")));
  if (!proyecto || proyecto.estado !== "publicado" || proyecto.etapaEstado !== "en_curso")
    return { error: "No hay una etapa en curso para cargar aportes." };
  const monto = entero(texto(f, "monto"));
  const nombre = texto(f, "nombre");
  if (monto <= 0 || monto > MONTO_MAXIMO) return { error: "Revisá el monto." };
  if (!nombre) return { error: "Completá el nombre de quien aportó." };
  const empresa = f.get("empresa") === "on";

  let comprobanteId: string | null;
  try {
    comprobanteId = await guardarArchivo(f.get("comprobante"), false);
  } catch (error) {
    return { error: (error as Error).message };
  }
  const id = await crearAporte({
    etapaId: proyecto.etapaId,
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

  await crearProyecto(m.clubId, m.id, {
    titulo: titulo.slice(0, 80),
    necesidad: necesidad.slice(0, 50),
    descripcion: descripcion.slice(0, 600),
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

  const proveedor = texto(f, "proveedor");
  const montoGastado = entero(texto(f, "monto"));
  const fechaCompra = texto(f, "fecha");
  if (!proveedor) return { error: "Completá el proveedor." };
  if (montoGastado <= 0) return { error: "Completá el monto gastado." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaCompra)) return { error: "Completá la fecha de compra." };

  try {
    await enviarRendicion(etapa.id, m.id, {
      proveedor: proveedor.slice(0, 120),
      montoGastado,
      fechaCompra,
      texto: texto(f, "texto").slice(0, 600),
      facturaId: await guardarArchivo(f.get("factura"), false),
      fotoAntesId: await guardarArchivo(f.get("foto_antes"), true),
      fotoDespuesId: await guardarArchivo(f.get("foto_despues"), true),
    });
  } catch (error) {
    return { error: (error as Error).message };
  }
  redirect("/panel/rendir?enviada=1");
}

/** El club edita su identidad: escudo y textos de su sección. */
export async function guardarClub(_: Estado, f: FormData): Promise<Estado> {
  const m = await exigirClub();
  let escudoId: string | null;
  try {
    escudoId = await guardarArchivo(f.get("escudo"), true, true);
  } catch (error) {
    return { error: (error as Error).message };
  }
  await actualizarClub(m.clubId, {
    barrio: texto(f, "barrio").slice(0, 60),
    ciudad: texto(f, "ciudad").slice(0, 60),
    historia: texto(f, "historia").slice(0, 800),
    conduccion: texto(f, "conduccion").slice(0, 400),
    actividades: texto(f, "actividades").slice(0, 400),
    escudoId,
  });
  redirect("/panel/club?guardado=1");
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
  await exigirAdmin();
  const escena = texto(f, "escena");
  await publicarProyecto(Number(texto(f, "id")), escena in ESCENAS ? escena : "generica");
  redirect("/admin");
}

export async function accionDevolver(f: FormData) {
  await exigirAdmin();
  await devolverProyecto(Number(texto(f, "id")));
  redirect("/admin");
}

export async function accionAprobarRendicion(f: FormData) {
  await exigirAdmin();
  await aprobarRendicion(Number(texto(f, "id")));
  redirect("/admin");
}

export async function accionReiniciar() {
  await exigirAdmin();
  if (MODO_DEMO) await reiniciarDatos();
  redirect("/admin?reiniciado=1");
}
