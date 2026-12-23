# Viajes compartidos: qué hace falta para que funcione entre vecinos

> Las cuentas, los perfiles y los roles ya están definidos en [cuentas-y-seguridad.md](cuentas-y-seguridad.md). Donde este documento propone `perfiles` o `aceptaciones`, valen las tablas de esa etapa.

Hoy el módulo es una demostración. Los ejemplos están en `js/viajes-datos.js` y lo que se prueba vive en la memoria de la pestaña. Este documento describe la infraestructura necesaria, con Supabase como referencia. Sirve cualquier servicio equivalente con cuentas, base de datos PostgreSQL y permisos por fila.

## Qué se reemplaza

Solo `js/viajes-repositorio.js`. La página usa estas funciones asíncronas, que conservan su nombre:

| Función | Qué hace |
| --- | --- |
| `listar()` | Publicaciones vigentes |
| `obtener(id)` | Una publicación con las solicitudes que la persona puede ver |
| `publicar(datos)` | Crea una publicación |
| `responder(id, { lugares })` | Pide un lugar u ofrece un traslado. El nombre sale de la cuenta |
| `aceptar(id, idSolicitud)` y `rechazar(id, idSolicitud)` | Decide quien publicó |
| `cancelarSolicitud(id, idSolicitud)` | Cancela quien la envió |
| `cerrar(id, "cancelado" o "finalizado")` | Cierra quien publicó |

Además hay que quitar los ejemplos, los avisos de demostración y la posibilidad de actuar por las dos partes (`DetalleViaje`): cada persona verá solo las acciones que le corresponden.

## Tablas

| Tabla | Campos principales |
| --- | --- |
| `perfiles` | `id` (el de la cuenta), `nombre_de_pila`, `suspendido` |
| `viajes` | `id`, `autor_id`, `tipo` (ofrece, necesita), `origen`, `destino`, `fecha`, `hora`, `ida_vuelta`, `hora_regreso`, `equipaje`, `dias` (0 a 6), `lugares`, `pasajeros`, `flexibilidad`, `acepta_mandados`, `observaciones`, `cierre` (vacío, cancelado, finalizado), `creado_en` |
| `solicitudes` | `id`, `viaje_id`, `autor_id`, `lugares`, `estado` (pendiente, aceptada, rechazada, cancelada), `creada_en` |
| `mensajes` | `id`, `solicitud_id`, `autor_id`, `texto`, `enviado_en` |
| `notificaciones` | `id`, `destinatario_id`, `viaje_id`, `mensaje`, `leida_en` |
| `reportes` | `id`, `autor_id`, `viaje_id` o `perfil_id`, `motivo`, `resuelto_en` |
| `aceptaciones` | `perfil_id`, `version_condiciones`, `aceptada_en` |

El estado del viaje no se guarda: se calcula con `cierre` y las solicitudes, igual que `estadoDelViaje()` en `js/viajes-logica.js`.

`acepta_mandados` indica que quien conduce está dispuesto a hacer algún mandado. Es voluntario, empieza en falso y no crea ninguna obligación. Más adelante se podrá relacionar con las publicaciones de la categoría Mandados y favores de Ayuda vecinal ([requisitos](ayuda-base-de-datos.md)): el pedido lo hace un vecino y quien conduce lo acepta o lo rechaza.

## Permisos

Con permisos por fila (RLS) activos en todas las tablas:

- **Viajes:** cualquiera lee los vigentes. Solo publica quien tiene cuenta, no está suspendido y aceptó las condiciones. Solo modifica su autor.
- **Solicitudes:** las leen quien publicó y quien la envió. El público ve solo la cantidad de lugares libres.
- **Mensajes:** los leen y escriben las dos partes, y solo con la solicitud aceptada.
- **Notificaciones:** las lee su destinatario.
- **Reportes:** los crea cualquier cuenta y los lee la administración.
- **Perfiles:** el público ve solo el nombre de pila.

En la página se usa únicamente la clave pública. La clave de servicio nunca se sube al repositorio.

## Reglas que debe aplicar el servidor

Las del navegador ayudan a completar, pero se pueden saltear. Hay que repetirlas en la base de datos:

1. **Lugares:** aceptar una solicitud en una función transaccional que bloquee el viaje, para que dos aceptaciones simultáneas no superen los lugares.
2. **Cambios de estado:** solo los previstos. Una solicitud rechazada o cancelada no vuelve a pendiente.
3. **Vencimiento:** no devolver viajes cuya salida ya pasó, en hora de Salta (`America/Argentina/Salta`). Los recurrentes se muestran 30 días desde su inicio.
4. **Finalización:** permitirla solo después de la hora de salida. La demostración no lo exige, para poder recorrer el flujo.
5. **Datos personales:** rechazar teléfonos, correos, patentes, documentos y domicilios en los textos públicos, como `datoNoPermitido()`.
6. **Abuso:** una solicitud activa por persona y viaje, nadie responde a su propia publicación, y un límite de publicaciones por día.

## Decisiones pendientes

- **Viajes recurrentes:** en la demostración, una solicitud vale para todos los días del viaje. Para reservar por fecha hace falta una tabla `salidas` con los lugares de cada día.
- **Identificación:** cómo ingresan los vecinos y si se comprueba que viven en el barrio. Sin un procedimiento real, no se debe mostrar a nadie como verificado.
- **Gastos compartidos:** siguen deshabilitados hasta consultar la normativa de transporte y las condiciones del seguro.
- **Privacidad:** redactar la política, definir cuánto tiempo se guardan los viajes y mensajes, y cómo se piden borrar. Conviene una consulta profesional.
- **Reportes:** quién los revisa y en qué plazo.
- **Notificaciones:** dentro del sitio, por correo o en el teléfono.

## Orden sugerido

1. Cuentas y perfiles.
2. Tablas, permisos y funciones, con pruebas de cada permiso.
3. Reemplazo de `js/viajes-repositorio.js`.
4. Mensajes privados y notificaciones.
5. Reportes y su revisión.
6. Prueba con pocos vecinos antes de abrirlo al barrio.
