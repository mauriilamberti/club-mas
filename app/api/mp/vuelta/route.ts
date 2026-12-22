import { redirect } from "next/navigation";
import { registrar } from "@/lib/control";
import { conectarCuenta, leerEstado, repartoActivo } from "@/lib/mercadopago";
import { exigirClub } from "@/lib/sesion";

/**
 * Vuelta desde Mercado Pago después de que la entidad autorizó (o no) a Club +.
 * Solo vale para la misma persona que salió a conectar, con su sesión abierta.
 */
export async function GET(pedido: Request) {
  const m = await exigirClub();
  const q = new URL(pedido.url).searchParams;
  const estado = leerEstado(q.get("state") ?? "");
  const codigo = q.get("code") ?? "";
  let resultado = "error";
  if (repartoActivo() && estado && estado.clubId === m.clubId && estado.miembroId === m.id && codigo) {
    try {
      const usuario = await conectarCuenta(m.clubId, codigo);
      await registrar(m, "Conectó la cuenta de Mercado Pago de la entidad", `${m.clubNombre} · cuenta ${usuario}`);
      resultado = "conectada";
    } catch (error) {
      console.error(error);
    }
  } else if (!codigo) resultado = "cancelada";
  redirect(`/panel/club?mp=${resultado}#mercadopago`);
}
