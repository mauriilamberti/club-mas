import { NextResponse } from "next/server";
import { urlBase } from "@/lib/config";
import { abrirSesionSocio, enlaceSocioValido } from "@/lib/socios";

/** Enlace que llega por correo: abre la sesión del socio y lo lleva a su credencial. */
export async function GET(pedido: Request) {
  const q = new URL(pedido.url).searchParams;
  const s = q.get("s") ?? "";
  if (!enlaceSocioValido(s, q.get("v") ?? "", q.get("f") ?? "")) {
    return NextResponse.redirect(`${urlBase()}/socios?vencido=1`, 303);
  }
  await abrirSesionSocio(Number(s));
  return NextResponse.redirect(`${urlBase()}/socios/credencial`, 303);
}
