# Clasificados: qué hace falta para que funcione entre vecinos

> Las cuentas, los perfiles y los roles ya están definidos en [cuentas-y-seguridad.md](cuentas-y-seguridad.md). Donde este documento propone `perfiles` o `aceptaciones`, valen las tablas de esa etapa.

Hoy el módulo es una demostración: los ejemplos están en `js/clasificados-datos.js` y lo que se prueba, incluidas las fotos y los guardados, vive en la memoria de la pestaña. Usa la misma infraestructura que [Viajes compartidos](viajes-base-de-datos.md) (cuentas, perfiles, mensajes, notificaciones y reportes). Acá está solo lo que se agrega.

## Qué se reemplaza

Solo `js/clasificados-repositorio.js`. La página usa estas funciones asíncronas, que conservan su nombre:

| Función | Qué hace |
| --- | --- |
| `listar()` y `obtener(id)` | Publicaciones, con `propia` y `guardado` según la cuenta |
| `publicar(datos)` y `editar(id, datos)` | Guarda la publicación y sus fotos |
| `cambiarPrecio(id, { precio, moneda })` | Actualiza solo el precio |
| `cambiarEstado(id, estado)` | Reserva, pausa, cierra o reactiva |
| `eliminar(id)` | Borra la publicación y sus fotos |
| `alternarFavorito(id)` | Guarda o quita de guardados |

Falta sumar `contactar(id, mensaje)` y habilitar los formularios de contacto y de reporte, que hoy no envían nada. También hay que quitar los ejemplos y los avisos de demostración. Con muchas publicaciones, los filtros de `filtrarClasificados()` pasan al servidor, con páginas de resultados.

## Tablas

| Tabla | Campos principales |
| --- | --- |
| `categorias_clasificados` | `id`, `nombre`, `icono`, `color`, `campos`, `es_inmueble`, `activa` |
| `clasificados` | `id`, `autor_id`, `tipo` (vendo, busco, intercambio, regalo), `categoria_id`, `titulo`, `descripcion`, `condicion`, `precio`, `moneda` (ARS, USD), `negociable`, `a_cambio`, `zona`, `entregas`, `detalles` (JSON con las características), `estado`, `en_ayuda`, `publicada`, `oculta_en`, `motivo_oculta` |
| `fotos_clasificados` | `id`, `clasificado_id`, `ruta`, `orden` (la 1 es la principal) |
| `favoritos` | `usuario_id`, `clasificado_id` (clave compuesta), `creado_en` |
| `contactos_clasificados` | `id`, `clasificado_id`, `interesado_id`, `estado` (abierto, cerrado, bloqueado), `creado_en` |

En `mensajes`, `notificaciones` y `reportes` hace falta una referencia opcional a la publicación o al contacto.

| Estado | Se ve en el listado | Quién lo pone |
| --- | --- | --- |
| Activo | Sí | Al publicar, reactivar o renovar |
| Reservado | Sí, con aviso | Quien publicó |
| Pausado | No | Quien publicó |
| Vendido o Resuelto | No | Quien publicó. Vendido es solo para ventas |
| Vencido | No | No se guarda: se calcula a los 30 días, como en `estadoDeClasificado()` |

## Imágenes

- **Almacenamiento:** un espacio de archivos (por ejemplo, Supabase Storage), fuera de la base. La base guarda solo la ruta, con el formato `clasificados/{autor_id}/{clasificado_id}/{foto_id}.webp`.
- **Límites:** hasta 5 fotos por publicación, JPG, PNG o WebP, 5 MB cada una. El servidor debe controlar cantidad, peso y contenido real del archivo.
- **Procesamiento:** borrar los metadatos, que pueden incluir la ubicación de la casa. Guardar una versión de 480 px para las tarjetas y otra de hasta 1.600 px para el detalle. El original no se conserva.
- **Permisos:** sube y borra solo quien es dueño de la publicación, y solo en su carpeta. Las fotos de publicaciones visibles son públicas. Las de pausadas, vencidas u ocultas, no: conviene un espacio privado con enlaces temporales.
- **Limpieza:** al eliminar una publicación se borran sus fotos. Una tarea periódica borra las subidas que no llegaron a publicarse.
- **Espacio:** con 5 fotos de unos 300 KB, 500 publicaciones ocupan cerca de 750 MB. Hay que comparar ese número con el plan gratuito vigente antes de elegir el servicio.

## Permisos

- **Publicaciones:** cualquiera lee las activas y reservadas que no estén ocultas. Publica quien tiene cuenta, no está suspendido y aceptó las condiciones. Modifica solo su autor.
- **Favoritos:** los lee y cambia solo su dueño. Quien publicó no ve quién la guardó.
- **Contactos y mensajes:** los leen y escriben las dos partes. Nadie se contacta a sí mismo. Cualquiera de las dos puede bloquear.
- **Perfil público:** nombre de pila. Teléfono, correo y domicilio no se muestran sin autorización.

## Reglas que debe aplicar el servidor

1. **Precio:** obligatorio en ventas, opcional en búsquedas (como máximo) y vacío en intercambios y regalos.
2. **Monedas:** ordenar y filtrar por precio solo dentro de una moneda. Si algún día se convierte, hay que mostrar la cotización, su fuente y su fecha.
3. **Datos personales:** rechazarlos en los textos públicos, como `datoPersonal()`.
4. **Productos no permitidos:** `productoProhibido()` es un primer control por palabras. Se puede eludir y puede equivocarse, así que no reemplaza la revisión de una persona.
5. **Repetidos y exceso:** como `motivoParaNoPublicar()`: ni dos activas con el mismo título ni más de 10 activas por persona. Sumar un límite por día y comparar fotos y textos parecidos.

## Moderación

- Los motivos de reporte ya están en el formulario, sin envío.
- La administración necesita una cola con las publicaciones reportadas o dudosas, y poder ocultar, pedir cambios, derivar al directorio de emprendimientos o suspender una cuenta. Cada decisión queda registrada con su motivo y se le avisa a quien publicó.
- Lo ilegal o peligroso se oculta mientras se revisa. Varios reportes de personas distintas también pueden ocultarla en forma provisoria.
- Falta decidir quién modera, en qué plazo y cómo se puede reclamar.

## Relación con otros módulos

- **Ayuda vecinal:** un regalo con `en_ayuda` se muestra también en Donaciones. Es el mismo registro: Ayuda vecinal lo lee y enlaza a su detalle, sin copiarlo. Hoy los dos módulos solo se enlazan.
- **Emprendimientos:** van en tablas distintas. Las ventas habituales y los servicios corresponden al directorio.
- **Envíos El Mollar:** el detalle ofrece ver el traslado en el directorio. Es opcional, sin comisión y sin relación con la compraventa. El texto "próxima apertura" sale de `js/emprendimientos.js`.

El sitio no procesa pagos ni guarda datos bancarios.
