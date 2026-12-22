import { redirect } from "next/navigation";
import { enlaceConexion, repartoActivo } from "@/lib/mercadopago";
import { exigirClub } from "@/lib/sesion";

/** La entidad sale hacia Mercado Pago para autorizar a Club + a cobrar en su cuenta. */
export async function GET() {
  const m = await exigirClub();
  if (!repartoActivo()) redirect("/panel/club?mp=no-disponible#mercadopago");
  redirect(enlaceConexion(m.clubId, m.id));
}
