# Base de datos

Todo vive en un proyecto de Supabase (PostgreSQL). El sitio, en GitHub Pages, le habla directo desde el navegador con la clave pública. Lo que protege los datos son los permisos de la base, no la página.

## Diagrama

Los nombres de las columnas son los principales. El detalle completo está en `supabase/migrations`.

```mermaid
erDiagram
  comunidades ||--o{ perfiles : "barrio de"
  comunidades ||--o{ publicaciones : ""
  comunidades ||--o{ emprendimientos : ""
  comunidades ||--o{ comunicados : ""

  perfiles ||--|| datos_privados : ""
  perfiles ||--|| preferencias_privacidad : ""
  perfiles ||--|| roles_usuario : ""
  perfiles ||--o| suspensiones : ""
  perfiles ||--o{ aceptaciones : ""
  documentos_legales ||--o{ aceptaciones : ""

  perfiles ||--o{ publicaciones : publica
  publicaciones ||--o| viajes : detalle
  publicaciones ||--o| ayudas : detalle
  publicaciones ||--o| clasificados : detalle
  publicaciones ||--o| actividades : detalle
  publicaciones ||--o{ imagenes : ""
  publicaciones ||--o{ solicitudes : recibe
  publicaciones ||--o{ favoritos : ""
  perfiles ||--o{ solicitudes : envia
  perfiles ||--o{ favoritos : guarda
  actividades ||--o| puntos_encuentro : ""
  actividades ||--o{ novedades_actividad : ""

  categorias ||--o{ emprendimientos : ""
  categorias ||--o{ ayudas : ""
  categorias ||--o{ clasificados : ""
  categorias ||--o{ actividades : ""
  emprendimientos ||--o| emprendimientos_internos : ""
  emprendimientos ||--o{ emprendimiento_responsables : ""
  perfiles ||--o{ emprendimiento_responsables : administra
  emprendimientos |o--o{ actividades : organiza

  publicaciones |o--o{ conversaciones : "sobre"
  emprendimientos |o--o{ conversaciones : "sobre"
  conversaciones ||--o{ participantes : ""
  conversaciones ||--o{ mensajes : ""
  perfiles ||--o{ participantes : ""
  perfiles ||--o{ mensajes : escribe
  perfiles ||--o{ bloqueos : bloquea
  perfiles ||--o{ notificaciones : recibe
  perfiles ||--o| preferencias_notificaciones : ""

  perfiles |o--o{ reportes : envia
  publicaciones |o--o{ reportes : "sobre"
  emprendimientos |o--o{ reportes : "sobre"
  conversaciones |o--o{ reportes : "sobre"
  perfiles |o--o{ registro_moderacion : actor

  perfiles {
    uuid id PK "la cuenta de Supabase Auth"
    text nombre_visible
    timestamptz residencia_verificada_en
  }
  publicaciones {
    uuid id PK
    modulo modulo
    uuid autor_id FK
    text titulo
    text estado
    timestamptz archivada_en
    timestamptz oculta_en
    text cambios_pedidos
  }
  solicitudes {
    uuid id PK
    uuid publicacion_id FK
    uuid autor_id FK
    int cantidad
    estado_solicitud estado
  }
  emprendimientos {
    text id PK
    estado_emprendimiento estado
    jsonb propuesta "cambios sin aprobar"
  }
  reportes {
    bigint id PK
    motivo_reporte motivo
    text copia "como estaba al reportarla"
    estado_reporte estado
    text resolucion
  }
  registro_moderacion {
    bigint id PK
    text accion
    text motivo
    timestamptz creado_en
  }
```

## Cómo está pensada

- **Una publicación, un detalle.** `publicaciones` tiene lo común a los cuatro módulos: autor, título, estado, fechas y moderación. Cada módulo agrega su tabla. Así las solicitudes, los favoritos, las imágenes, los mensajes y los reportes funcionan igual para todos.
- **Una solicitud para todo.** Pedir lugar en un viaje, ofrecerse a ayudar y anotarse en una actividad son la misma tabla, `solicitudes`. Los estados son pendiente, aceptada, rechazada, espera, interesada y cancelada.
- **Sin sobreventa.** Los lugares libres no se guardan: se calculan. Las funciones que los tocan bloquean primero la publicación, así que dos pedidos simultáneos se atienden de a uno.
- **Vencimientos.** Se calculan con la hora de Salta al consultar. No hace falta ningún proceso automático.
- **Emprendimientos aparte.** Lo comercial tiene sus propias tablas. Los datos internos (responsable y contacto) están en `emprendimientos_internos` y nunca salen en el directorio.
- **Fichas preparadas.** `emprendimientos.preparada` marca las que cargó la administración por otra persona. Un disparador impide aprobarlas hasta que su responsable las autoriza.
- **Invitaciones.** `invitaciones` guarda la huella del código, el emprendimiento, el vencimiento y qué cuenta la usó. El nombre anotado se borra al usarla.

- **Buscar.** `explorar()` compara cada palabra, sin acentos ni plural, con el contenido de las publicaciones vigentes. No usa un índice: con 1.000 publicaciones tarda menos de 50 milisegundos.

## Quién puede hacer qué

Todas las tablas tienen RLS y arrancan cerradas. Hay dos formas de llegar a los datos:

**Directo, con políticas**

| Tabla | Sin cuenta | Con cuenta |
| --- | --- | --- |
| `comunidades`, `categorias` | Leer | Leer |
| `comunicados` | Leer los vigentes, sin la cuenta que los publicó | Igual |
| `documentos_legales` | Leer | Leer |
| `perfiles`, `datos_privados`, `preferencias_privacidad` | Nada | Leer y editar los propios, por columnas |
| `roles_usuario`, `aceptaciones`, `suspensiones` | Nada | Leer lo propio |
| `favoritos`, `bloqueos` | Nada | Leer, agregar y quitar los propios |
| `notificaciones` | Nada | Leer las propias y marcarlas como leídas |
| `preferencias_notificaciones` | Nada | Leer y editar las propias |

**Solo por funciones**

Publicaciones y sus detalles, solicitudes, imágenes, emprendimientos, invitaciones, conversaciones, mensajes, reportes, consultas, configuración y registro de moderación. Nadie las lee ni las escribe directo, ni siquiera la administración desde el sitio. Cada función comprueba quién la llama:

| Funciones | Quién las usa |
| --- | --- |
| `publicaciones_de`, `explorar`, `emprendimientos_publicos`, `perfiles_visibles` | Todos, también sin cuenta |
| `publicar`, `responder`, `iniciar_conversacion`, `enviar_mensaje`, `reportar`, `enviar_emprendimiento` | Cuentas activas, con límites por día o por hora |
| `resolver_solicitud`, `cambiar_estado`, `cambiar_precio`, `archivar_publicacion`, `eliminar_publicacion`, `comunicar_novedad`, `suspender_fecha`, `definir_punto_encuentro`, `quitar_participante` | Solo quien publicó |
| `cancelar_solicitud` | Solo quien la envió |
| `mis_publicaciones`, `mis_emprendimientos`, `mis_conversaciones`, `mensajes_de`, `mis_movimientos`, `pendientes` | Cada persona, sobre lo suyo |
| `consultar_administracion`, `mis_consultas` | Cada persona, sobre lo suyo. También con la cuenta suspendida, hasta 5 por día |
| `admin_consultas`, `responder_consulta` | Solo la administración |
| `admin_reportes`, `atender_reporte`, `revisar_conversacion` | Permiso `ver_reportes` |
| `admin_publicaciones`, `moderar_publicacion` | Permiso `ocultar_publicaciones` |
| `admin_usuarios`, `admin_antecedentes`, `suspender_cuenta`, `reactivar_cuenta` | Permiso `suspender_cuentas` |
| `admin_emprendimientos`, `revisar_emprendimiento`, `editar_ficha`, `guardar_categoria` | Permiso `revisar_emprendimientos` |
| `crear_invitacion`, `anular_invitacion`, `admin_invitaciones`, `preparar_emprendimiento`, `descartar_ficha` | Solo la administración |
| `invitacion_vigente` | Solo la función del servidor, `aceptar-invitacion` |
| `mi_correo_comprobado` | Cada persona, sobre su cuenta |
| `asignar_rol`, `verificar_residencia`, `asignar_responsable`, comunicados, configuración, `admin_registro`, `admin_imagenes_sin_uso` | Solo la administración |

El asistente de seguridad de Supabase avisa que estas funciones se ejecutan con permisos elevados (`SECURITY DEFINER`) y que hay tablas con RLS y sin políticas. Las dos cosas son a propósito: es lo que mantiene cerradas las tablas.

El esquema `privado` tiene las reglas internas y no se publica en la API.

### Mensajes privados

Solo los lee quien participa. La administración no tiene acceso general. `revisar_conversacion()` es la única excepción y exige todo esto a la vez:

- un reporte abierto sobre esa conversación;
- una justificación escrita, que queda en el registro con quién y cuándo;
- que quien revisa no sea parte del reporte.

Muestra hasta 50 mensajes anteriores al reporte y ninguno posterior.

### Imágenes

La página reduce cada imagen y la vuelve a dibujar antes de subirla: así se pierden los metadatos, que pueden incluir la ubicación. Se guardan una de hasta 1600 píxeles y una miniatura de 480.

El servidor acepta solo archivos JPEG, de hasta 800 KB, en la carpeta de la propia cuenta y hasta el límite de imágenes por persona.

Hay dos límites que conviene conocer. El servidor controla el tipo declarado y el tamaño, no el contenido de la foto. Y el depósito `publicaciones` es público: si se oculta una publicación, su foto deja de aparecer en el sitio, pero quien tenga la dirección exacta la puede abrir hasta que se borre. Las fotos de perfil están en un depósito privado.

### Textos

La página muestra todo lo que escriben las personas como texto, nunca como código. Además, la base rechaza correos, teléfonos, direcciones web, patentes y domicilios en los textos públicos, precios en Viajes y Ayuda, y productos no permitidos en Clasificados. Son filtros simples: ayudan, pero no reemplazan a la moderación.

## Otros barrios

`comunidades` tiene hoy una sola fila, `el-mollar`, y las personas, publicaciones, emprendimientos y comunicados ya la indican. El sitio todavía no filtra por barrio, porque no hace falta con uno solo. Para sumar otro habría que:

1. agregar la fila en `comunidades`;
2. sumar el barrio como dato en `publicaciones_de()`, `emprendimientos_publicos()` y los comunicados;
3. pedirlo en el registro;
4. decidir si cada barrio tiene su propia administración.

## Páginas comerciales independientes

Envíos El Mollar y Soluciones Tecnológicas no usan esta base: cada una tiene la suya, en Cloudflare, y no comparten datos ni cuentas. Si alguna página futura usara las cuentas de este proyecto, estas son las reglas:

- **Otro esquema para lo comercial.** Productos, pedidos, presupuestos y clientes van en un esquema aparte, por ejemplo `comercio`, con el identificador del emprendimiento en cada tabla. No se mezclan con las tablas de la comunidad.
- **Permisos por emprendimiento.** Las políticas miran `emprendimiento_responsables`: quien administra un negocio ve solo lo de ese negocio. La administración de El Mollar Conecta no ve pedidos ni clientes por tener ese rol.
- **La cuenta se comparte, los datos no.** Un comercio recibe solo lo que la persona le envía al hacer un pedido.
- **Otra dirección.** No hay que publicarlas bajo `alangastoncaro13.github.io`: podrían leer la sesión de este sitio. Ver [Cuentas y seguridad](cuentas-y-seguridad.md).

Nada de esto está creado todavía.

## Migraciones

Están en `supabase/migrations`, se aplican en orden y una sola vez. No se editan después de aplicarlas: un cambio va en un archivo nuevo.

| Archivo | Qué hace |
| --- | --- |
| `20261223000100` a `20261223000300` | Cuentas, permisos y fotos de perfil |
| `20261224000100_modelo_comunidad` | Barrios, publicaciones, módulos, solicitudes y emprendimientos |
| `20261224000200_comunicacion_y_moderacion` | Conversaciones, notificaciones, reportes, comunicados y RLS |
| `20261224000300_reglas_internas` | Límites, controles de texto, lugares y vigencia |
| `20261224000400_funciones_comunidad` | Lo que usa la página |
| `20261224000500_administracion` | Panel y moderación |
| `20261224000600_imagenes` | Depósito, permisos de ejecución y eliminación de cuenta |
| `20261224000700_datos_iniciales` | Límites, categorías y los tres emprendimientos |
| `20261224000800_correcciones_de_seguridad` | Correcciones de la auditoría. Ver [Seguridad](SECURITY.md#correcciones-de-la-auditoría) |
| `20261224000900_alta_acompanada` | Invitaciones y fichas preparadas. Va junto con la función `aceptar-invitacion` |
| `20261224001000_direcciones_web` | Publicaciones, novedades y perfiles sin direcciones web |
| `20261224001100_navegacion` | Explorar, Mi actividad y quitar a un participante |
| `20261225000100_consultas` | Consultas a la administración. Una conversación se borra cuando se va la última persona |
| `20261226000100_paginas_y_claves` | Enlaces a las páginas de Envíos El Mollar y Soluciones Tecnológicas, e índices de tres claves foráneas |

En Supabase figuran con el mismo nombre y otro número, que es la hora en que se aplicaron. Todas agregan: ninguna borró datos.
