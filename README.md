# Club +

Crowdfunding para entidades deportivas de Jujuy. Un solo proyecto Next.js con el sitio público, el panel del club y el panel del equipo de Club +.

Esta es la **demo**: funciona completa con datos de ejemplo y sin cobrar plata real.

## Probarla en tu máquina

```bash
npm install
npm run dev
```

Abrí http://localhost:3000. No hace falta configurar nada: sin variables de entorno usa una base Postgres embebida (PGlite) que se guarda en `.data/` y un pago simulado en lugar de Mercado Pago.

Accesos de ejemplo, en `/ingresar` (clave `demo1234`, o los botones de acceso rápido):

| Usuario | Qué ve |
| --- | --- |
| `gorriti@clubmas.demo` | Panel del Club Gorriti |
| `lapachos@clubmas.demo` | Panel de un club que ya rindió una etapa |
| `equipo@clubmas.demo` | Panel de Club +: revisión, números y correos |

### Recorrido para mostrar

1. Inicio, proyecto destacado, **Ver y aportar**. El dibujo se enciende con el avance.
2. Aportar: monto, datos, **Pagar con Mercado Pago** (simulado) y la pantalla de gracias con la barra actualizada. O **Prefiero transferir al club**, con comprobante.
3. Entrar como Club Gorriti: confirmar la transferencia, cargar un aporte en efectivo, compartir. En **Club** se cambia el escudo y se suben fotos.
4. Cargar un aporte de $130.000 completa la etapa: se habilita **Rendir**.
5. Entrar como equipo de Club +: aprobar la rendición. Se publica, se abre la etapa 2 con el sobrante y quedan los correos en **Correos**.
6. En el panel de Club +, **Reiniciar los datos de ejemplo** deja todo como al principio.

## Publicarla (Vercel + Supabase, sin costo)

1. Subir este repositorio a GitHub e importarlo en Vercel como proyecto nuevo.
2. Crear un proyecto en Supabase (plan gratis) y copiar la cadena de conexión *Transaction pooler*.
3. En Vercel, cargar `DATABASE_URL` y `SESSION_SECRET` (ver `.env.example`) y desplegar. La primera visita crea las tablas y carga los datos de ejemplo.
4. Opcional: `MP_ACCESS_TOKEN` de prueba para usar el checkout real de Mercado Pago, y `RESEND_API_KEY` para que los correos salgan.

Sin `DATABASE_URL` en Vercel el sitio también abre, pero la base vive en memoria y se reinicia sola: sirve para mirar, no para una demo larga.

## Dónde está cada cosa

| Qué querés cambiar | Dónde |
| --- | --- |
| Montos sugeridos, plazo de 30 días, comisión del 10%, cálculo de la meta | `lib/config.ts` |
| Colores, tipografía, botones, barra | `app/globals.css` (variables al principio) |
| Dibujos de los proyectos | `components/escenas.tsx` |
| Clubes, proyectos y aportes de ejemplo | `supabase/seed.sql` |
| Tablas | `supabase/migrations/0001_esquema.sql` |
| Consultas y reglas (confirmar aporte, completar etapa, aprobar rendición) | `lib/datos.ts` |
| Formularios y permisos de cada acción | `app/acciones.ts` |
| Mercado Pago | `lib/mercadopago.ts`, `app/api/mp/webhook` |
| Correos | `lib/correo.ts` |
| Sesión del panel | `lib/sesion.ts` |
| Identidad de cada club (escudo, fotos, textos, notas) | la carga el club en `/panel/club`; se ve en `/clubes/…` |
| Imagen para compartir y vista previa del link | `app/api/compartir/[slug]` |
| Textos de Cómo funciona, Preguntas, Privacidad, Términos | `app/(sitio)/…` |

Después de cambiar `seed.sql` o el esquema: reiniciar los datos desde el panel de Club +, o borrar la carpeta `.data/`.

## Reglas que ya están aplicadas

- Se aporta sin cuenta: nombre, apellido, DNI y correo. En el sitio solo se ve el nombre, y se puede ocultar. Nunca montos, DNI ni correos.
- La barra mide la etapa en curso y suma solo aportes confirmados. Una transferencia cuenta cuando el club la confirma.
- La meta publicada incluye comisiones (presupuesto × 1,18).
- Cada etapa dura 30 días. Al llegar a la meta o vencer el plazo, el club rinde; cuando Club + aprueba, se publica y se abre la etapa siguiente con el sobrante.
- Queda registrado quién del club cargó o confirmó cada aporte.
- El destacado del inicio es el proyecto al que menos le falta.

## Lo que es de demo y hay que cambiar antes de cobrar de verdad

- **Sesión del panel**: cookie firmada con usuarios de ejemplo. Reemplazar `lib/sesion.ts` por Supabase Auth.
- **Archivos** (comprobantes, facturas, fotos): se guardan en la base. Mudarlos a Supabase Storage, con bucket privado para comprobantes y facturas.
- **Mercado Pago**: con `MP_CLIENT_ID` y `MP_CLIENT_SECRET` cada entidad conecta su cuenta desde su panel (OAuth), cobra ahí y la comisión de Club + se separa en el mismo pago (`marketplace_fee`). Está escrito pero no se probó contra Mercado Pago con credenciales reales: hay que hacer un aporte de prueba antes de abrir un proyecto.
- **Paso a real**: la página `/admin/lanzamiento` lista lo que falta y borra los datos de ejemplo creando el primer usuario real.
- **Sobrante**: se calcula como recaudado − 10% − gastado. No descuenta la comisión de Mercado Pago.
- **Un proyecto activo por club**: si un club tiene dos publicados, el panel muestra el más antiguo.
- Sin transacciones de base de datos, sin límite de intentos en los formularios, sin políticas RLS.
- Empresas (patrocinio e igualación) todavía no tienen formulario: un aporte de empresa se carga desde el panel del club.
- Privacidad y Términos son borradores.
