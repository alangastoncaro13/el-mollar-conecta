# Costos y límites

Hoy el proyecto cuesta cero: GitHub Pages y el plan gratuito de Supabase. No hay ningún servicio pago activado.

Los valores de Supabase son los de su [página de precios](https://supabase.com/pricing), consultada el 23 de diciembre de 2026. Están en dólares y pueden cambiar.

## Plan gratuito

| Recurso | Límite | Qué lo consume acá |
| --- | --- | --- |
| Usuarios activos por mes | 50.000 | Un barrio está muy lejos |
| Base de datos | 500 MB | Publicaciones, mensajes y notificaciones. Es sobre todo texto |
| Archivos | 1 GB | Fotos. Es lo primero que se puede llenar |
| Descarga por mes | 5 GB, más 5 GB desde caché | Fotos y consultas |
| Tamaño por archivo | 50 MB | El sitio limita a 800 KB |
| Conexiones en tiempo real | 200 | No se usan |
| Llamadas a Edge Functions por mes | 500.000 | Dos o tres por cada invitación |
| Proyectos activos | 2 | Este y otro |

Otras condiciones: se pausa después de una semana sin actividad y no incluye copias de seguridad.

**Cuántas fotos entran.** Si una foto y su miniatura ocupan unos 300 KB juntas, en 1 GB entran alrededor de 3.400. Es una estimación: depende de cada foto.

## Qué hace el sitio para gastar menos

- Achica las fotos antes de subirlas y usa miniaturas en los listados.
- Pide las publicaciones de a 100 y las muestra de a 24. No trae las vencidas de otras personas.
- Guarda los archivos del sitio en el dispositivo: después de la primera visita solo se descargan datos y fotos.
- No usa tiempo real. Una conversación abierta consulta cada 15 segundos.
- Pone límites por persona a publicaciones, mensajes, solicitudes e imágenes. Se cambian en el panel.
- Borra las notificaciones de más de 120 días cuando llega una nueva.
- Deja borrar desde el panel las imágenes que no usa ninguna publicación.

## Costos posibles más adelante

Nada de esto está contratado, y no se activa sin autorización.

| Qué | Cuándo haría falta | Costo |
| --- | --- | --- |
| Supabase Pro | Para que no se pause, tener copias diarias de 7 días o superar los límites | Desde 25 dólares por mes. Incluye 8 GB de base, 100 GB de archivos y 250 GB de descarga |
| Excedentes de Pro | Solo si se superan esos límites y se desactiva el tope de gasto, que viene activado | Archivos: 0,0213 por GB. Descarga: 0,09 por GB. Base: 0,125 por GB |
| Servicio de correo | Antes de abrir el registro | Suele haber opciones gratuitas para pocos correos. Hay que compararlas al momento de elegir |
| Dominio propio | Para separar este sitio de otras páginas o tener una dirección más corta | Un pago anual, según dónde se registre |
| Avisos en el teléfono o por correo | Cuando los avisos internos no alcancen | Depende del servicio. La base ya guarda lo necesario para sumarlos |

El plan se contrata por organización de Supabase. Si se pasa a Pro la organización donde está este proyecto, los demás proyectos que haya ahí también pagan su propio cómputo.
