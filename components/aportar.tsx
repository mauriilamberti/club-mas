"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { iniciarAporte, type Estado } from "@/app/acciones";
import { MONTOS, MONTO_MINIMO, MONTO_POR_DEFECTO } from "@/lib/config";
import { pesos } from "@/lib/formato";

function useMonto(inicial: number) {
  const enLista = MONTOS.includes(inicial);
  const [fijo, setFijo] = useState(enLista ? inicial : MONTO_POR_DEFECTO);
  const [otro, setOtro] = useState(enLista || !inicial ? "" : String(inicial));
  const monto = Number(otro) > 0 ? Number(otro) : fijo;
  const bajo = monto < MONTO_MINIMO;
  return { fijo, otro, monto, bajo, setFijo, setOtro };
}

function Selector({ m }: { m: ReturnType<typeof useMonto> }) {
  return (
    <div>
      <p className="subtitulo" style={{ fontSize: 15, marginBottom: 8 }}>¿Cuánto querés aportar?</p>
      <div className="montos">
        {MONTOS.map((v) => (
          <button
            key={v}
            type="button"
            className="monto"
            aria-pressed={!(Number(m.otro) > 0) && m.fijo === v}
            onClick={() => {
              m.setFijo(v);
              m.setOtro("");
            }}
          >
            {pesos(v)}
          </button>
        ))}
      </div>
      <label className="campo" style={{ marginTop: 10, fontWeight: 400, fontSize: 13, color: "var(--texto-2)" }}>
        Otro monto
        <input
          type="number"
          inputMode="numeric"
          name="otro"
          min={MONTO_MINIMO}
          placeholder="$"
          value={m.otro}
          onChange={(e) => m.setOtro(e.target.value)}
          aria-invalid={m.bajo || undefined}
        />
        <span className="ayuda" role={m.bajo ? "alert" : undefined} style={m.bajo ? { color: "var(--rojo)", fontWeight: 600 } : undefined}>
          El aporte mínimo es de {pesos(MONTO_MINIMO)}.
        </span>
      </label>
    </div>
  );
}

/** Columna derecha de la página del proyecto (escritorio): elegir monto y seguir. */
export function AporteRapido({ slug }: { slug: string }) {
  const m = useMonto(MONTO_POR_DEFECTO);
  return (
    <div className="aporte-rapido">
      <Selector m={m} />
      {m.bajo ? (
        <button type="button" className="boton grande ancho" disabled>
          Aportar {pesos(m.monto)}
        </button>
      ) : (
        <Link href={`/proyectos/${slug}/aportar?monto=${m.monto}`} className="boton grande ancho">
          Aportar {pesos(m.monto)} <span className="mas" aria-hidden="true">+</span>
        </Link>
      )}
      <p className="chico">
        Después completás nombre, apellido, DNI y correo, y pagás con Mercado Pago o transferencia.
      </p>
    </div>
  );
}

/** Pantalla de aporte: monto y datos en un solo paso. */
export function FormularioAporte({ slug, montoInicial, pago }: { slug: string; montoInicial: number; pago: "mercadopago" | "simulado" | "ninguno" }) {
  const m = useMonto(montoInicial);
  const [estado, accion, enviando] = useActionState<Estado, FormData>(iniciarAporte, {});
  return (
    <form action={accion} className="columna">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="monto" value={m.fijo} />
      <Selector m={m} />
      <div className="dos">
        <label className="campo">
          Nombre
          <input type="text" name="nombre" autoComplete="given-name" required maxLength={60} />
        </label>
        <label className="campo">
          Apellido
          <input type="text" name="apellido" autoComplete="family-name" required maxLength={60} />
        </label>
      </div>
      <label className="campo">
        DNI
        <input type="text" name="dni" inputMode="numeric" required placeholder="No se muestra en el sitio" maxLength={10} />
      </label>
      <label className="campo">
        Correo electrónico
        <input type="email" name="email" autoComplete="email" required placeholder="Para mandarte la constancia" maxLength={120} />
      </label>
      <label className="casilla">
        <input type="checkbox" name="anonimo" /> No mostrar mi nombre en la lista de aportantes
      </label>
      {estado.error && <p className="error" role="alert">{estado.error}</p>}
      <div className="columna" style={{ gap: 10 }}>
        {pago !== "ninguno" && (
          <button type="submit" name="medio" value="mercadopago" className="boton ancho" disabled={enviando || m.bajo}>
            Pagar {pesos(m.monto)} con Mercado Pago
          </button>
        )}
        <button type="submit" name="medio" value="transferencia" className={pago === "ninguno" ? "boton ancho" : "boton secundario ancho"} disabled={enviando || m.bajo}>
          {pago === "ninguno" ? `Aportar ${pesos(m.monto)} por transferencia` : "Prefiero transferir al club"}
        </button>
      </div>
      <p className="chico">
        {pago === "simulado"
          ? "Demo: no se cobra nada. El botón abre un pago simulado en lugar de Mercado Pago."
          : pago === "ninguno"
            ? "La transferencia va directo a la cuenta de la entidad. Después subís el comprobante y la entidad lo confirma."
            : "El pago se hace en Mercado Pago y va directo a la cuenta de la entidad. Club + no ve ni guarda los datos de tu tarjeta."}{" "}
        Usamos tus datos solo para la constancia y los avisos del proyecto. <Link href="/privacidad" className="enlace">Privacidad</Link>.
      </p>
    </form>
  );
}
