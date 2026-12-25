# Arquitectura

Cómo está armado el sitio. Las tablas, los permisos y las migraciones están en [Base de datos](base-de-datos.md).

## Panorama

```mermaid
flowchart LR
  N[Navegador] <--> W[Service worker: copia de los archivos públicos]
  W -->|HTML, CSS, JS y tipografías| P[GitHub Pages, rama main]
  N -->|fotos ilustrativas| U[Unsplash]
  N -->|HTTPS y clave publicable| S[Supabase]
  S --> A[Auth: cuentas]
  S --> B[PostgreSQL: funciones y RLS]
  S --> F[Storage: imágenes]
  S --> E[Edge Function: invitaciones]
  E --> A
```

- **Sin servidor propio.** Son 21 páginas estáticas. No hay framework, npm ni compilación. `pruebas/` usa npm, pero no forma parte del sitio.
- **Una sola Edge Function.** `aceptar-invitacion` crea la cuenta de quien recibió una invitación, algo que la página no puede hacer con el registro cerrado. No decide nada: la invitación la valida la base.
- **Sin procesos programados.** Los vencimientos se calculan al consultar.
- **Sin tiempo real.** Una conversación abierta consulta cada 15 segundos.

## Capas

| Capa | Archivos | Responsabilidad |
| --- | --- | --- |
| Configuración | `config.js` | Dirección y clave publicable, versión de los documentos legales |
| Conexión | `conexion.js`, `sesion.js` | Único cliente de Supabase, errores en español, si hay sesión |
| Acceso | `acceso.js` | Pide la cuenta o los pasos que faltan antes de una acción |
| Servicios comunes | `publicaciones.js`, `coordinacion.js`, `cuenta-servicio.js` | Publicar, responder, imágenes, mensajes, reportes y cuentas |
| Piezas comunes | `comun.js`, `comunidad.js`, `components.js`, `icons.js` | Fechas de Salta, escape de texto, controles, encabezado y menú |
| Módulos | `viajes-*`, `ayuda-*`, `clasificados-*`, `actividades-*` | Ver abajo |
| Directorio | `directorio.js`, `componentes-directorio.js`, `emprendimientos.js`, `pagina-emprendimiento*.js`, `pagina-publicar.js` | Búsqueda, fichas y solicitudes de alta |
| Navegación | `resultados.js`, `pagina-explorar.js`, `pagina-actividad.js`, `data.js` | Buscar en todo, solicitudes propias y recibidas, menú |
| Aplicación | `aplicacion.js`, `sw.js`, `manifest.webmanifest` | Instalación, versiones nuevas y falta de conexión |
| Paneles | `admin-*`, `perfil-*`, `pagina-mensajes.js`, `pagina-notificaciones.js`, `pagina-publicaciones.js` | Administración y espacio personal |

Los scripts son clásicos, con `defer`, y comparten el espacio global. El orden en cada HTML importa.

### Partes de un módulo

| Parte | Qué hace |
| --- | --- |
| `datos` | Categorías, estados y límites que se muestran |
| `logica` | Reglas puras: estado, vigencia, filtros y orden |
| `repositorio` | Traduce entre los nombres de la página y los de la base. Con `?demo` usa los ejemplos |
| `componentes` | Devuelven HTML como texto |
| `formulario(s)` | Campos, validación y lectura |
| `pagina` | Vistas, eventos y navegación |

Cada módulo es un solo HTML con varias vistas, según la parte de la dirección que sigue al `#`: `#lista`, `#publicar`, `#publicacion/id`, `#condiciones`.

## De un toque a la base

1. La página valida para ayudar a la persona.
2. El repositorio llama a una función de la base, por ejemplo `publicar()`.
3. La función comprueba la cuenta, el permiso, los límites y el contenido, y guarda todo o nada.
4. Las que descuentan lugares bloquean primero la publicación, así dos pedidos simultáneos no se superponen.
5. La página vuelve a pedir los datos y dibuja el resultado.

Casi todas las tablas están cerradas: la API pública solo permite llamar funciones. Algunas reglas están en JavaScript y también en SQL. **La versión que vale es la de SQL**; si cambia una, hay que cambiar la otra.

## Aplicación instalable

`sw.js` guarda una copia de los archivos públicos del sitio, los que figuran en su lista, cada uno con su huella. Así abre rápido y gasta pocos datos: en la segunda visita solo se piden los datos.

- **Lo que no guarda:** publicaciones, mensajes, perfiles, sesiones ni fotos. Van siempre a la red y no pasan por ahí.
- **Sin conexión** muestra `sin-conexion.html`. Los términos, la privacidad y las instrucciones se pueden leer igual. Los botones de enviar se frenan y no queda nada en cola: algo enviado más tarde podría repetirse o llegar cuando ya no corresponde.
- **Versiones.** Cada publicación cambia la lista. El navegador baja solo lo que cambió y la persona ve "Hay una versión nueva". Se aplica entera al tocar **Actualizar** o al cerrar el sitio, para no perder un formulario a medio escribir.

## Decisiones

| Decisión | Motivo | Qué implica |
| --- | --- | --- |
| Sitio estático sin framework | Costo cero y mantenimiento simple | Los nombres globales no se pueden repetir |
| Reglas en la base | La página se puede modificar desde el navegador | Un cambio de reglas necesita una migración |
| Una tabla `publicaciones` para los cuatro módulos | Mensajes, reportes, favoritos e imágenes funcionan igual en todos | Cada módulo agrega solo lo propio |
| Comercio separado de comunidad | Los emprendimientos tienen otras reglas y van a tener páginas propias | Tablas `emprendimientos*` aparte |
| Listados completos filtrados en el navegador | Un barrio genera pocas publicaciones | Se leen hasta 500 por módulo. Si se supera, hay que filtrar en la base. Explorar ya busca en la base, de a 20 |
| Invitar con un enlace, sin correo | No hay servicio de correo, y con quien se entrevistó se habla por WhatsApp | El correo de esas cuentas queda sin comprobar |
| Respaldo del directorio en `emprendimientos.js` | El directorio se ve aunque la base esté pausada | Hay que copiar ahí los cambios importantes |

## Límites conocidos

- Una publicación abierta se pone al día cada minuto y al volver a la página, salvo que la persona esté escribiendo en ella.
- Al compartir una publicación por WhatsApp, la vista previa muestra el módulo, no esa publicación: con páginas estáticas no hay forma de armar una distinta para cada una.
- `robots.txt` solo vale en la raíz del dominio, que no es de este repositorio. Las páginas privadas se excluyen de los buscadores con `noindex`.
- Todas las páginas de `alangastoncaro13.github.io` comparten la sesión guardada en el navegador. Ver [Seguridad](SECURITY.md).
- El sitio no filtra por barrio, aunque los datos ya lo guardan.
- Con el plan gratuito, Supabase se pausa después de una semana sin uso. Ver [Costos y límites](costos.md).
