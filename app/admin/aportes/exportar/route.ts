import { ESTADOS_APORTE, buscarAportes, nombreMedio } from "@/lib/datos";
import { fechaCorta } from "@/lib/formato";
import { exigirAdmin } from "@/lib/sesion";

/** Entre comillas, y sin dejar que una celda se lea como fórmula al abrirla en Excel. */
function celda(valor: unknown) {
  let t = String(valor ?? "");
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
  return `"${t.replace(/"/g, '""')}"`;
}

/** Los aportes del filtro, en un archivo que Excel abre directo (CSV con punto y coma). */
export async function GET(pedido: Request) {
  await exigirAdmin();
  const p = new URL(pedido.url).searchParams;
  const aportes = await buscarAportes(
    { q: p.get("q") ?? "", estado: p.get("estado") ?? "", clubId: Number(p.get("club")) || undefined, medio: p.get("medio") ?? "" },
    50000,
  );
  const filas = [
    ["Fecha", "Nombre", "Apellido", "DNI", "Correo", "Club", "Proyecto", "Etapa", "Medio", "Estado", "Monto"],
    ...aportes.map((a) => [
      fechaCorta(a.creado_el), a.nombre, a.apellido, a.dni, a.email, a.club, a.proyecto, a.etapa,
      nombreMedio(a.medio), ESTADOS_APORTE[a.estado], a.monto,
    ]),
  ];
  const csv = "﻿" + filas.map((f) => f.map(celda).join(";")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="aportes-club-mas-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
