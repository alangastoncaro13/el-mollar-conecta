# Actividades: qué hace falta para que funcione entre vecinos

> Las cuentas, los perfiles y los roles ya están definidos en [cuentas-y-seguridad.md](cuentas-y-seguridad.md). Donde este documento propone `perfiles` o `aceptaciones`, valen las tablas de esa etapa.

Hoy el módulo es una demostración: los ejemplos están en `js/actividades-datos.js` y lo que se prueba vive en la memoria de la pestaña. Usa la misma infraestructura que [Viajes compartidos](viajes-base-de-datos.md) (cuentas, perfiles, mensajes, notificaciones y reportes). Acá está solo lo que se agrega.

## Qué se reemplaza

Solo `js/actividades-repositorio.js`. La página usa estas funciones asíncronas, que conservan su nombre:

| Función | Qué hace | Quién puede |
| --- | --- | --- |
| `listar()` y `obtener(id)` | Actividades, con `propia` según la cuenta y la cantidad de participantes | Todos |
| `publicar(datos)` | Crea la actividad y sube su imagen | Con cuenta |
| `editar(id, datos)` | Cambia los datos. Si cambia el horario, queda reprogramada | Organizador |
| `participar(id, { personas })` | Pide un lugar, entra en la lista de espera o manifiesta interés | Con cuenta |
| `cancelarParticipacion(id, idSolicitud)` | Libera el lugar | Quien participa |
| `aceptar`, `rechazar` y `pasarAEspera(id, idSolicitud)` | Administran las solicitudes | Organizador |
| `abrirInscripciones(id)`, `comunicar(id, mensaje)` y `suspenderProxima(id)` | Administran la actividad | Organizador |
| `cambiarGrupo(id, estado)` | Cambia el estado de un grupo de interés | Organizador |
| `cerrar(id, "cancelada" o "finalizada")` | Cierra y archiva | Organizador |

También hay que quitar los ejemplos, los avisos de demostración y la posibilidad de actuar por las dos partes (`Organizar`), y habilitar el envío de reportes.

## Tablas

| Tabla | Campos principales |
| --- | --- |
| `categorias_actividades` | `id`, `nombre`, `icono`, `color`, `activa` |
| `actividades` | `id`, `organizador_id`, `modalidad` (encuentro, organizada, interes), `categoria_id`, `titulo`, `descripcion`, `imagen`, `fecha`, `desde`, `hasta`, `zona`, `punto_encuentro` (privado), `cupo`, `publico`, `requisitos`, `materiales`, `precio`, `precio_por`, `arancelada`, `proximamente`, `reprogramada`, `grupo` (estado del grupo de interés), `cierre`, `oculta_en`, `motivo_oculta` |
| `organizadores` | `id`, `usuario_id`, `nombre_publico`, `emprendimiento_id` (opcional) |
| `recurrencias` | `actividad_id`, `frecuencia`, `dias`, `fin` |
| `fechas_suspendidas` | `actividad_id`, `fecha` |
| `participaciones` | `id`, `actividad_id`, `usuario_id`, `personas`, `estado` (pendiente, aceptada, espera, rechazada, cancelada, interesada), `adulto_responsable`, `creada_en` |
| `novedades_actividades` | `id`, `actividad_id`, `mensaje`, `creada_en` |

Las solicitudes, los participantes, la lista de espera y los interesados son la misma tabla (`participaciones`) con distinto estado. Los cupos no se guardan: se calculan. En `notificaciones`, `mensajes` y `reportes` hace falta una referencia opcional a la actividad.

## Estados

| Estado | Cuándo |
| --- | --- |
| Próximamente | Está publicada, pero no abrió las inscripciones |
| Inscripciones abiertas o Cupos completos | Según los lugares libres |
| En curso | Entre el horario de inicio y el de fin |
| Finalizada | Pasó su última fecha o la cerró quien organiza |
| Cancelada | La canceló quien organiza |
| Reprogramada | Cambió el horario. Se muestra junto con otro estado |

Se calculan igual que en `estadosDeActividad()`. Los de los grupos (buscando participantes, grupo formado, activo, inactivo) los elige quien organiza.

## Reglas que debe aplicar el servidor

1. **Cupos:** confirmar un lugar y controlar el cupo en una misma transacción, para que dos confirmaciones a la vez no lo superen.
2. **Lista de espera:** por orden de llegada. Cuando se libera un lugar se le avisa a quien organiza, que decide.
3. **Recurrentes:** la inscripción vale para todas las fechas. "Mensual" repite el mismo día de la semana: por ejemplo, el segundo sábado. Sin fecha de fin, se repite durante 180 días.
4. **Reprogramación:** conviene pedir a los confirmados que vuelvan a confirmar.
5. **Comercial:** toda actividad arancelada o de un emprendimiento se marca como comercial, como en `esComercial()`. No se puede desactivar.
6. **Emprendimientos:** solo la persona responsable de la ficha puede vincularla.
7. **Orden:** por fecha y después alfabético, sin prioridad para nadie.
8. **Contenido:** rechazar datos personales como `datoPersonal()`. `actividadNoPermitida()` es un primer control por palabras: no reemplaza la revisión de una persona.

## Privacidad y menores

- El público ve la cantidad de participantes. Los nombres los ve solo quien organiza.
- El punto de encuentro exacto se comparte solo con las personas confirmadas. Un domicilio particular requiere el consentimiento de quien vive ahí.
- No se crean cuentas ni se guardan nombres, edades o fotos de menores. Participan dentro de la solicitud de un adulto, que deja registrada su responsabilidad.
- Antes de abrir actividades infantiles reales, hay que definir con asesoramiento qué autorización se pide y cómo se guarda.
- A las imágenes se les borran los metadatos, como en [Clasificados](clasificados-base-de-datos.md).

## Moderación

Los motivos de reporte ya están en el formulario, sin envío. La administración necesita poder ocultar una actividad, pedir cambios, corregir la marca de comercial y suspender una cuenta. Lo peligroso o que involucre a menores se oculta mientras se revisa. No se muestra a nadie como "verificado" sin un procedimiento real.

## Relación con otros módulos

- **Viajes compartidos:** hoy solo se enlaza. Después, `viajes.actividad_id` permite buscar traslados para una actividad.
- **Ayuda vecinal:** hoy los voluntariados solo se enlazan. No hay que duplicar registros.
- **Directorio:** se vincula con `emprendimiento_id`. `actividades.html?emprendimiento=id` muestra las de uno.
- **Perfiles:** "Mis actividades" pasa a depender de la cuenta.
- **Notificaciones:** los textos de `avisos` muestran qué se enviaría en cada paso. Faltan los recordatorios antes de cada fecha.

El sitio no procesa pagos, no cobra comisiones y no guarda datos bancarios.
