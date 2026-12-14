"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { metaDesdePresupuesto } from "@/lib/config";
import { pesos } from "@/lib/formato";

export function NavPanel({ enlaces }: { enlaces: [string, string][] }) {
  const ruta = usePathname();
  return (
    <nav className="panel-nav" aria-label="Secciones del panel">
      {enlaces.map(([href, etiqueta]) => (
        <Link key={href} href={href} aria-current={ruta === href || (href.split("/").length > 2 && ruta.startsWith(href + "/")) ? "page" : undefined}>
          {etiqueta}
        </Link>
      ))}
    </nav>
  );
}

/** Vuelve a pedir los datos cada tantos segundos: así los aportes aparecen solos. */
export function Actualizar({ segundos = 10 }: { segundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, segundos * 1000);
    return () => clearInterval(id);
  }, [router, segundos]);
  return null;
}

/** Campos del proyecto nuevo: muestra cómo se va a leer la frase y calcula la meta de cada etapa. */
export function CamposProyecto() {
  const [necesidad, setNecesidad] = useState("");
  const [presupuestos, setPresupuestos] = useState<string[]>(["", ""]);
  const primera = Number(presupuestos[0]) > 0 ? metaDesdePresupuesto(Number(presupuestos[0])) : 590000;
  return (
    <>
      <label className="campo">
        Nombre del proyecto
        <input type="text" name="titulo" placeholder="Luces para la cancha de inferiores" required maxLength={80} />
      </label>
      <label className="campo">
        La plata es para...
        <input type="text" name="necesidad" placeholder="prender las luces" required maxLength={50} value={necesidad} onChange={(e) => setNecesidad(e.target.value)} />
      </label>
      <div className="bloque" style={{ paddingTop: 12, gap: 4 }}>
        <p className="chico">Así se va a leer</p>
        <p className="frase frase-m">
          Faltan <span className="azul">{pesos(primera)}</span> para {necesidad.replace(/\.$/, "") || "prender las luces"}.
        </p>
      </div>
      <label className="campo">
        Contalo en dos o tres líneas
        <textarea name="descripcion" rows={3} maxLength={600} placeholder="Qué problema hay hoy, qué se compra y a quién beneficia" />
        <span className="ayuda">Es lo primero que se lee. Corto y claro.</span>
      </label>
      <label className="campo">
        El proyecto completo (opcional)
        <textarea name="detalle" rows={6} maxLength={4000} placeholder="Todo lo que alguien querría saber antes de aportar: qué se va a hacer, quién lo hace, en cuánto tiempo" />
        <span className="ayuda">Después de enviarlo vas a poder sumar planos y fotos desde Detalle e imágenes.</span>
      </label>
      <label className="campo">
        A quiénes beneficia (opcional)
        <textarea name="beneficia" rows={2} maxLength={600} placeholder="Cuántas personas y qué cambia para ellas" />
      </label>
      <div>
        <h2 className="subtitulo" style={{ marginBottom: 8 }}>Etapas</h2>
        {presupuestos.map((valor, i) => (
          <div key={i} className="etapa" style={{ gap: 8 }}>
            <span className="chico azul" style={{ fontWeight: 600 }}>Etapa {i + 1}</span>
            <input className="suelto" type="text" name="etapa_titulo" aria-label={`Qué se compra en la etapa ${i + 1}`} placeholder="Qué se compra en esta etapa" maxLength={60} />
            <input
              className="suelto"
              type="number"
              name="etapa_presupuesto"
              aria-label={`Presupuesto de la etapa ${i + 1}`}
              placeholder="Presupuesto $"
              min={0}
              value={valor}
              onChange={(e) => setPresupuestos(presupuestos.map((x, j) => (j === i ? e.target.value : x)))}
            />
            {Number(valor) > 0 && (
              <span className="chico">
                Meta que se publica: <b className="fuerte">{pesos(metaDesdePresupuesto(Number(valor)))}</b> (incluye comisiones). Plazo: 30 días desde que abre.
              </span>
            )}
          </div>
        ))}
        {presupuestos.length < 6 && (
          <button type="button" className="boton secundario chico-b ancho" onClick={() => setPresupuestos([...presupuestos, ""])}>
            Agregar etapa
          </button>
        )}
      </div>
    </>
  );
}
