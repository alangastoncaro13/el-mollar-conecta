# Pruebas

Resultados del 24 de diciembre de 2026.

## Dónde se probó

Las pruebas con varias cuentas se hicieron en una **copia local**, no en el proyecto publicado, para no crear personas falsas ni usar la cuenta real. La copia usa el mismo código del sitio y las mismas migraciones, con PostgreSQL 16 y PostgREST. El ingreso y el depósito de archivos se reemplazaron por un servidor de prueba que respeta las mismas políticas de la base.

Después de aplicar las migraciones en Supabase se compararon las dos bases: funciones, permisos de ejecución, columnas, restricciones, políticas, permisos por tabla y por columna, índices y disparadores, límites, categorías y emprendimientos. **Son idénticas.**

## Resumen

| Prueba | Resultado |
| --- | --- |
| Permisos y reglas de la base (`supabase/pruebas/seguridad.sql`) | 153 de 153 |
| Pedidos simultáneos (`supabase/pruebas/simultaneas.sh`) | 4 de 4 |
| Recorridos en el navegador con dos vecinos, una visita y dos dispositivos | 26 de 26 |
| Recorridos con una vecina, la administración y una visita | 31 de 31 |
| 24 vistas en celular sin cuenta y 42 en computadora con administración | Sin errores ni contenido desbordado |

## Pruebas integrales

Quedaron en `pruebas/` y se corren con un solo comando. Usan la copia local completa de Supabase, con su servidor de cuentas, su depósito de archivos y su correo de prueba reales, no un reemplazo.

| Prueba | Resultado |
| --- | --- |
| `seguridad.sql`, con 29 comprobaciones nuevas de las invitaciones | 211 de 211 |
| `simultaneas.sh` | 4 de 4 |
| Recorridos en el navegador | 18 de 18 |
| Base publicada comparada con la copia local | Idénticas |

Después, con la migración `20261224001000_direcciones_web`, se repitió todo: 239 de 239, 4 de 4 y 18 de 18.

Los recorridos cubren viajes, ayuda, clasificados y actividades de punta a punta, fotos, mensajes, emprendimientos, reportes, suspensiones, comunicados, invitaciones, perfil, privacidad, recuperación de la contraseña desde el enlace del correo, eliminación de la cuenta y todas las vistas en celular y en computadora.

## Repetición en la auditoría

El mismo día, sobre el commit `3fef818` y otra copia local creada desde cero:

| Prueba | Resultado |
| --- | --- |
| `seguridad.sql` | 153 de 153 |
| `simultaneas.sh` | 4 de 4 |
| 21 vistas sin cuenta, en celular y en computadora | Sin errores ni contenido desbordado |
| Recorrido con dos vecinos, una visita y la administración: publicar, solicitar, aceptar, avisar, escribir en privado y abrir el panel | 9 de 9 |
| Archivos publicados comparados con el repositorio | 100 de 100 iguales |
| Lectura de datos privados sin cuenta, en el proyecto publicado | Rechazada |

## Correcciones de seguridad

El mismo día, con la migración `20261224000800`:

| Prueba | Resultado |
| --- | --- |
| `seguridad.sql`, con 29 comprobaciones nuevas | 182 de 182 |
| Los casos nuevos sobre la base anterior | Fallan, como tenía que ser |
| `simultaneas.sh` | 4 de 4 |
| Recorrido en el navegador: 21 vistas en dos tamaños, dos vecinos, una visita y la administración | 15 de 15 |
| Base publicada comparada con la copia local | Idénticas |

## Resultado de cada punto

| Qué se probó | Cómo | Resultado |
| --- | --- | --- |
| Publicar en un dispositivo y verlo en otro | Ana publica un viaje en la computadora y una visita sin cuenta lo ve en otro navegador | Bien |
| Solicitudes de viaje | Beto pide dos lugares desde el celular | Bien |
| Actualización de lugares | Ana acepta y el viaje pasa a "Completo" para todos | Bien |
| No superar los lugares | 20 personas piden a la vez un viaje de 3 lugares | 3 confirmadas |
| No superar el cupo | 20 inscripciones a la vez en una actividad de 7 | 7 confirmadas |
| Un solo colaborador | 20 ofrecimientos aceptados a la vez | 1 confirmado |
| Doble toque | 15 toques seguidos al mismo botón | 1 solicitud |
| Colaboraciones | Beto pide ayuda, Ana se ofrece, Beto acepta y la marca como resuelta | Bien |
| Clasificados | Publicar con foto, editar y guardar en favoritos | Bien |
| Actividades | Proponer, inscribirse, confirmar y verla en Mis actividades | Bien |
| Mensajes | Escribir, responder, contador de no leídos. La respuesta aparece sola en el otro dispositivo | Bien |
| Bloqueos | Bloquear impide escribir de los dos lados y desbloquear lo revierte | Bien |
| Notificaciones | Llegan, se cuentan, se marcan como leídas y se pueden silenciar | Bien |
| Imágenes | Suben reducidas, sin datos de cámara ni ubicación, y se ven como miniatura. Un archivo falso se rechaza | Bien |
| Emprendimientos | Enviar, pedir cambios, corregir, aprobar y ver en el directorio. Los datos privados no aparecen | Bien |
| Reportes | Llegan al panel, se ocultan o restauran publicaciones, se piden cambios y se resuelve con motivo | Bien |
| Suspensiones | La cuenta suspendida ve el motivo, no puede publicar y lo suyo deja de mostrarse | Bien |
| Comunicados | Publicar, programar y retirar. El programado no se ve ni avisa antes de su fecha | Bien |
| Historial | Cada medida queda con fecha, responsable y motivo | Bien |
| Datos privados | Leer apellido, teléfono o datos internos de otra persona | Rechazado |
| Contenido ajeno | Editar, cancelar, archivar o eliminar publicaciones de otra persona | Rechazado |
| Conversaciones ajenas | Leerlas, escribir en ellas o reportarlas, también con administración | Rechazado |
| Subir de nivel | Darse un rol, usar funciones del panel o aprobarse un emprendimiento | Rechazado |
| Código en los textos | Publicar HTML con un script | Se muestra como texto |
| Persistencia | Cerrar sesión, volver a entrar y encontrar todo | Bien |
| Eliminar la cuenta | Borra lo publicado y avisa a quienes participaban | Bien |

## Lo que falta probar con cuentas reales

- El registro de un vecino con su correo, porque todavía no hay un servicio de envío.
- Subir una foto y recuperar una contraseña en el proyecto publicado.
- El uso en teléfonos reales. Se probó con el tamaño de pantalla de un celular en Chromium.

## Repetirlas

Con Docker, Node 22 y `psql`, desde la carpeta `pruebas`:

```
npm install
npx playwright install chromium
npm test
```

Cada corrida borra la copia local y la crea de nuevo. Los guiones se niegan a correr contra una base que no sea local. Para repetir un solo recorrido, con la copia ya levantada:

```
export ESTADO_LOCAL="$(npx supabase status -o json)"
node --test recorridos/viajes.mjs
```

`seguridad.sql` deshace todo al terminar. `simultaneas.sh` y los recorridos crean cuentas de prueba.
