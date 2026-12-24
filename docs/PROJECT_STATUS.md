# Estado del proyecto

Auditado el 24 de diciembre de 2026 sobre el commit `3fef818` (Etapa 9E).

**En una línea:** los módulos están conectados de verdad a Supabase y publicados, pero el sitio no está listo para recibir vecinos. Faltan correcciones de seguridad, el servicio de correo y la revisión legal.

## Sincronización

| Qué | Estado |
| --- | --- |
| GitHub Pages y `main` | Iguales, los 100 archivos auditados |
| Base de Supabase y `supabase/migrations` | Iguales: 10 migraciones, funciones, políticas, columnas y restricciones |
| Datos cargados | 3 emprendimientos, 39 categorías. Todavía sin publicaciones de vecinos |

## Funciones

**Funciona** quiere decir conectado a la base y probado en una copia local con varias cuentas. En el proyecto publicado solo se comprobaron el registro y el ingreso de la primera cuenta y la lectura sin cuenta.

| Función | Estado | Observaciones |
| --- | --- | --- |
| Pantalla principal | Parcial | Accesos y comunicados funcionan. El buscador es solo visual y "Explorar" no tiene página |
| Directorio | Funciona | Búsqueda, filtros, fichas, altas con aprobación |
| Consultas a emprendimientos | Sin activar | Los tres emprendimientos no tienen responsable asignado |
| Viajes compartidos | Funciona | Compartir gastos está deshabilitado a propósito |
| Ayuda vecinal | Funciona | |
| Clasificados | Funciona | |
| Actividades | Funciona | |
| Mis publicaciones | Funciona | |
| Cuentas y perfiles | Parcial | Sin SMTP, los vecinos no reciben el correo de confirmación |
| Mensajes privados | Funciona | Consulta cada 15 segundos |
| Notificaciones | Parcial | Solo dentro del sitio. Las preferencias de correo y teléfono existen en la base, sin uso |
| Panel de administración | Funciona | Ocho secciones |
| Reportes y moderación | Parcial | Funciona, con correcciones pendientes |
| Términos y privacidad | Parcial | Publicados. Falta revisión profesional y un correo de contacto |
| Demostración (`?demo`) | Simulada | Ejemplos inventados, con cartel. No guarda nada |

Páginas externas: Drugstore El Mollar tiene la suya. Envíos El Mollar y Soluciones Tecnológicas todavía no.

## Problemas abiertos

Los de seguridad están en el informe privado de la auditoría, por el motivo que explica [Seguridad](SECURITY.md#riesgos-abiertos). Además:

- Los listados leen hasta 500 publicaciones por módulo.
- Las páginas de mensajes y de administración, sin cuenta, no tienen un título principal visible para lectores de pantalla.
- Hay siete claves foráneas sin índice. No se nota con pocos datos.
- Cuatro comentarios en `js/*-repositorio.js` mencionan documentos que ya no están en el repositorio.
- Las pruebas del navegador no están guardadas en el repositorio y ninguna corre sola.

## Sin comprobar en el proyecto publicado

- Registro de un vecino, recuperación de contraseña y eliminación de una cuenta.
- Subida de fotos.
- Teléfonos reales y navegadores distintos de Chromium.

## Pendiente de la persona responsable

1. Ingresar y aceptar en **Mi perfil** la versión del 24 de diciembre de los términos.
2. Asignarse como responsable de sus emprendimientos en el panel, después de la etapa de correcciones.
3. Elegir un servicio de correo (SMTP).
4. Conseguir la revisión profesional de los términos y la privacidad.
5. Definir un correo de contacto.

Los resultados de las pruebas están en [Pruebas](pruebas.md).
