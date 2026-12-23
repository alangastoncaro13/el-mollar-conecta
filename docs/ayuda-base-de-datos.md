# Ayuda vecinal: qué hace falta para que funcione entre vecinos

> Las cuentas, los perfiles y los roles ya están definidos en [cuentas-y-seguridad.md](cuentas-y-seguridad.md). Donde este documento propone `perfiles` o `aceptaciones`, valen las tablas de esa etapa.

Hoy el módulo es una demostración: los ejemplos están en `js/ayuda-datos.js` y lo que se prueba vive en la memoria de la pestaña. Usa la misma infraestructura que [Viajes compartidos](viajes-base-de-datos.md) (cuentas, perfiles, mensajes, notificaciones y reportes). Acá está solo lo que se agrega.

## Qué se reemplaza

Solo `js/ayuda-repositorio.js`. La página usa estas funciones asíncronas, que conservan su nombre:

| Función | Qué hace |
| --- | --- |
| `listar()` | Publicaciones, con su estado |
| `obtener(id)` | Una publicación con las respuestas que la persona puede ver |
| `publicar(datos)` | Crea una publicación y sube su imagen |
| `responder(id)` | Ofrece ayuda o pide colaboración. El nombre sale de la cuenta |
| `aceptar(id, idRespuesta)` y `rechazar(id, idRespuesta)` | Decide quien publicó |
| `cancelarRespuesta(id, idRespuesta)` | Cancela quien la envió |
| `cerrar(id, "resuelto" o "cancelado")` | Cierra quien publicó |

También hay que quitar los ejemplos, los avisos de demostración y la posibilidad de actuar por las dos partes (`DetalleAyuda`).

## Tablas

| Tabla | Campos principales |
| --- | --- |
| `categorias_ayuda` | `id`, `nombre`, `icono`, `color`, `activa` |
| `ayudas` | `id`, `autor_id`, `tipo` (necesita, ofrece), `categoria_id`, `titulo`, `descripcion`, `fecha`, `zona`, `imagen`, `observaciones`, `detalles` (JSON con los campos propios de la categoría), `cierre` (vacío, resuelto, cancelado), `publicada` |
| `respuestas_ayuda` | `id`, `ayuda_id`, `autor_id`, `estado` (pendiente, aceptada, rechazada, cancelada), `creada_en` |

El estado de la publicación no se guarda: se calcula igual que en `estadoDeAyuda()`.

| Estado | Cuándo |
| --- | --- |
| Disponible | No hay respuestas en curso |
| Pendiente de confirmación | Alguien respondió y falta aceptar |
| En coordinación | Quien publicó aceptó una respuesta |
| Resuelto o Cancelado | Lo cerró quien publicó |

En `mensajes`, `notificaciones` y `reportes` hace falta una referencia opcional a la publicación o a la respuesta de ayuda.

## Permisos

- **Publicaciones:** cualquiera lee las vigentes. Publica quien tiene cuenta, no está suspendido y aceptó las condiciones. Modifica solo su autor.
- **Respuestas:** las leen quien publicó y quien la envió. El público ve solo el estado de la publicación.
- **Mensajes:** los leen y escriben las dos partes, y solo con la respuesta aceptada.

## Reglas que debe aplicar el servidor

1. **Una aceptada por vez**, dentro de una transacción. Si se cancela, las pendientes se pueden aceptar.
2. **Vencimiento** al pasar el plazo o, sin plazo, a los 30 días, en hora de Salta. En objetos perdidos la fecha es del hecho y no un plazo.
3. **Datos personales y precios:** rechazarlos en los textos públicos, como `datoNoPermitido()`.
4. **Imágenes:** aceptar solo JPG, PNG o WebP de hasta 5 MB, comprobar el contenido real del archivo, reducirlas y borrar sus metadatos, que pueden incluir la ubicación. Borrarlas junto con la publicación.
5. **Abuso:** una respuesta activa por persona, nadie responde a su propia publicación y un límite de publicaciones por día.

## Moderación

- Cada publicación y cada persona se pueden reportar. El formulario ya está, sin envío.
- La administración necesita una pantalla para ver los reportes, ocultar una publicación y suspender una cuenta. Agregar a `ayudas` los campos `oculta_en` y `motivo_oculta`.
- El contenido ilegal o peligroso se oculta mientras se revisa.
- Falta decidir quién modera, en qué plazo y cómo se puede reclamar.
- No se piden ni se guardan datos bancarios, y nadie figura como verificado sin un procedimiento real.

## Separación con los emprendimientos

Los datos comunitarios (`ayudas`, `viajes`) y los comerciales (`emprendimientos`) van en tablas distintas, igual que hoy están en archivos distintos. No comparten categorías ni solicitudes.

## Relación con Viajes compartidos

Quien ofrece un viaje ya puede marcar que está dispuesto a hacer algún mandado (`acepta_mandados`). Es una indicación voluntaria. Para conectar los dos módulos alcanza con una referencia opcional `viaje_id` en `respuestas_ayuda`: quien conduce ofrece ayuda en un mandado e indica con qué viaje lo haría. No debe haber asignación automática, tarifas ni pagos.
