# Guía de administración

El panel está en `admin.html`. Se llega desde **Mi perfil** y solo funciona con una cuenta de administración o de moderación. Quien modera ve únicamente las secciones que tiene permitidas.

## Antes de empezar

1. Ingresá al sitio y aceptá en **Mi perfil** la versión nueva de los términos y la política.
2. En **Panel > Emprendimientos**, buscá cada negocio tuyo, tocá **Asignar responsable** y elegí tu cuenta. Desde ahí vas a recibir las consultas y vas a poder proponer cambios en su ficha.

## Tareas habituales

| Quiero | Dónde |
| --- | --- |
| Ver cuántas personas y publicaciones hay | Resumen |
| Invitar a alguien | Invitaciones |
| Preparar la ficha de otra persona | Emprendimientos |
| Aprobar, pedir cambios, rechazar o suspender un emprendimiento | Emprendimientos |
| Corregir una ficha o cambiar una categoría del directorio | Emprendimientos |
| Atender un reporte | Reportes |
| Responder una consulta | Consultas |
| Ocultar una publicación, volver a mostrarla o pedir cambios | Publicaciones, o desde el reporte |
| Suspender o reactivar una cuenta | Usuarios |
| Sumar a alguien a la moderación | Usuarios > Cambiar rol |
| Publicar un corte de agua u otra novedad | Comunicados |
| Cambiar límites, por ejemplo publicaciones por día | Ajustes |
| Liberar espacio borrando imágenes sin uso | Ajustes |
| Ver quién hizo qué y cuándo | Registro |

## Sumar a alguien con una invitación

Para sumar vecinos de a uno, después de conversar con ellos. El registro general sigue cerrado.

1. **Prepará la ficha**, si es por un emprendimiento: **Panel > Emprendimientos > Preparar la ficha de otra persona**. Cargá lo que te contó. No se publica. Si no hay emprendimiento, salteá este paso.
2. **Creá la invitación** en **Panel > Invitaciones**: anotá para quién es y elegí su emprendimiento.
3. **Mandale el enlace** con el botón de WhatsApp o copiándolo. Se ve una sola vez, sirve para una sola cuenta y vence a los 7 días. Mandalo solo a esa persona: quien lo tenga lo puede usar.
4. **La persona crea su cuenta** con su correo y una contraseña que elige ella. No se la pidas ni la elijas vos. Queda a cargo de su ficha.
5. **La persona revisa la ficha y la autoriza.** Hasta entonces figura como **Sin autorizar** y no se puede publicar.
6. **La aprobás** en **Panel > Emprendimientos**. Desde ahí recibe consultas en **Mensajes**.

Si el enlace se perdió, creá otra invitación: la anterior deja de servir. Si la persona se arrepintió, **Anular** la invitación y **Descartar** la ficha borran lo que habías cargado.

**Pediles que anoten su contraseña.** Mientras no haya un servicio de correo, quien la olvide no la puede recuperar.

## Reportes

1. **Tomar** el reporte avisa al resto que lo estás mirando.
2. Decidí la medida: nada, pedir cambios, ocultar o suspender. Casi todas piden un motivo, que recibe la persona afectada.
3. **Resolver** o **desestimar**, con una explicación. Quien reportó recibe un aviso sin detalles.

Los ocho motivos son información engañosa, spam, contenido inapropiado, posible estafa, acoso, datos personales, artículos prohibidos y otro.

Si el reporte es sobre una conversación, los mensajes no se ven de entrada. Hay que escribir para qué se necesitan, y eso queda registrado. Nadie puede atender un reporte que envió o que es sobre lo suyo.

## Consultas

Son las que llegan desde la página [Contacto](https://alangastoncaro13.github.io/el-mollar-conecta/contacto.html). Las ve solo la administración, no la moderación. La respuesta la lee solo esa persona, con una notificación, y no se puede cambiar después de enviarla. Una cuenta suspendida también puede escribir, para pedir que se revise la medida.

## Comunicados

Llevan fecha de publicación y de vencimiento, y se muestran y se ocultan solos. Aparecen siempre firmados por la administración de El Mollar Conecta, con la aclaración de que no son avisos oficiales del barrio ni de una autoridad. Si repetís un aviso de otra fuente, por ejemplo un corte de servicio, decí de dónde salió.

## Verificación de vecinos

Un correo confirmado no prueba quién es alguien ni dónde vive. La marca de residencia verificada se pone a mano, después de comprobarlo por un medio que decidas, y explicando cómo se comprobó. No copies números de documento en esa explicación.

## Roles

- La moderación recibe permisos de a uno: ver reportes, ocultar publicaciones, suspender cuentas y revisar emprendimientos.
- Solo la administración asigna roles. Siempre tiene que quedar al menos una persona con ese rol.
- Quien modera no puede tomar medidas sobre la administración ni sobre otras personas que moderan, tampoco sobre sus publicaciones.
- Nadie decide sobre lo propio: ni sus publicaciones, ni su emprendimiento, ni un reporte sobre ellos. Mientras haya una sola persona en la administración, ella sí puede con sus publicaciones y emprendimientos, y queda registrado.
- Conviene que haya una segunda persona de confianza en la administración: si perdés el acceso a tu cuenta, puede devolvértelo.

## Mantenimiento

- **Pausa.** Con el plan gratuito, Supabase pausa el proyecto después de una semana sin uso. Se reactiva desde su panel con **Restore project**. Mientras tanto el sitio abre, pero no muestra publicaciones ni permite ingresar.
- **Copias de seguridad.** El plan gratuito no las hace. Antes del lanzamiento conviene descargar una cada tanto, con la herramienta de Supabase: `supabase db dump --data-only -f copia.sql`. Ese archivo tiene datos personales y nunca va al repositorio.
- **Espacio.** Una vez por mes, mirá en el panel de Supabase cuánto se usa. Ver [Costos y límites](costos.md).
- **Cambios en la base.** Siempre con una migración nueva, probada antes en una copia local.

## Abrir el registro a los vecinos

Hoy está cerrado: Supabase no acepta cuentas nuevas y la página lo avisa. Quienes ya tienen cuenta ingresan igual. Para abrirlo hace falta:

1. configurar un servicio de correo, como explica [Cuentas y seguridad](cuentas-y-seguridad.md);
2. que un profesional revise los términos y la política de privacidad;
3. publicar un correo de contacto, en `CORREO_CONTACTO` de `js/config.js` y en los términos y la privacidad;
4. activar **Allow new users to sign up** en Supabase, en **Authentication > Sign In / Providers**;
5. cambiar `REGISTRO_ABIERTO` a `true` en `js/config.js`.
