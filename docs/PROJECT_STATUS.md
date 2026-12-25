# Estado del proyecto

Actualizado el 25 de diciembre de 2026, con la versión candidata para el piloto.

**En una línea:** los módulos están conectados de verdad a Supabase y publicados, y se puede sumar vecinos de a uno, con una invitación. Se puede instalar en el teléfono y tiene buscador general. Para abrir el registro faltan el servicio de correo, la revisión legal y una prueba con vecinos.

## Sincronización

| Qué | Estado |
| --- | --- |
| GitHub Pages y `main` | Se publica desde `main`. Los archivos se comparan después de cada publicación |
| Base de Supabase y `supabase/migrations` | Iguales: 15 migraciones, funciones, políticas, columnas y restricciones |
| Datos cargados | 3 emprendimientos, 39 categorías. Todavía sin publicaciones de vecinos |

## Funciones

**Funciona** quiere decir conectado a la base y probado con varias cuentas en una copia local. Los recorridos principales se probaron también en el proyecto publicado, con cuentas temporales que se eliminaron: ver [Pruebas](pruebas.md#prueba-en-el-sitio-publicado).

| Función | Estado | Observaciones |
| --- | --- | --- |
| Pantalla principal | Funciona | Muestra las últimas publicaciones. La foto de portada es ilustrativa, hasta tener una del barrio |
| Explorar y buscador | Funciona | Busca en todos los módulos y en el directorio, con los resultados agrupados |
| Contacto con la administración | Funciona | Con cuenta. Probado en la copia local. Falta el correo, para quien no tiene cuenta |
| Mi actividad | Funciona | Solicitudes enviadas, recibidas y participaciones |
| Aplicación instalable | Funciona | Probada en Chromium. Falta en teléfonos reales |
| Directorio | Funciona | Búsqueda, filtros, fichas, altas con aprobación |
| Consultas a emprendimientos | Sin activar | Los tres emprendimientos no tienen responsable asignado |
| Viajes compartidos | Funciona | Compartir gastos está deshabilitado a propósito |
| Ayuda vecinal | Funciona | |
| Clasificados | Funciona | |
| Actividades | Funciona | En los grupos, el punto de encuentro se pasa por mensaje privado |
| Alta acompañada | Funciona | La administración invita con un enlace. El registro general sigue cerrado |
| Mis publicaciones | Funciona | |
| Cuentas y perfiles | Parcial | El ingreso funciona. El registro está cerrado. Sin SMTP nadie puede recuperar su contraseña |
| Mensajes privados | Funciona | Consulta cada 15 segundos |
| Notificaciones | Parcial | Solo dentro del sitio. Las preferencias de correo y teléfono existen en la base, sin uso |
| Panel de administración | Funciona | Nueve secciones |
| Reportes y moderación | Funciona | |
| Términos y privacidad | Parcial | Publicados. Falta revisión profesional y un correo de contacto |
| Demostración (`?demo`) | Simulada | Ejemplos inventados, con cartel. No guarda nada |

Páginas externas: Drugstore El Mollar tiene la suya. Envíos El Mollar y Soluciones Tecnológicas todavía no.

## Problemas abiertos

Los de seguridad están en [Seguridad](SECURITY.md#pendientes). Además:

- Los listados leen hasta 500 publicaciones por módulo.
- La vista previa al compartir una publicación muestra el módulo, no esa publicación.
- Hay siete claves foráneas sin índice. No se nota con pocos datos.
- Las pruebas se corren a mano con un comando. Ninguna corre sola al subir un cambio.

## Sin comprobar en el proyecto publicado

- Una invitación aceptada por una persona real.
- Registro general y recuperación de contraseña, que necesitan el servicio de correo.
- Teléfonos reales, iPhone y navegadores distintos de Chromium.

## Pendiente de la persona responsable

1. Ingresar y aceptar en **Mi perfil** la versión del 24 de diciembre de los términos.
2. Asignarse como responsable de sus emprendimientos en el panel.
3. Elegir un servicio de correo (SMTP).
4. Conseguir la revisión profesional de los términos y la privacidad.
5. Definir un correo de contacto.
6. Mandar una foto propia para la portada.

Los resultados de las pruebas están en [Pruebas](pruebas.md).
