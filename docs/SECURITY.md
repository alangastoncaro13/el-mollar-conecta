# Seguridad

Reglas vigentes, correcciones y límites conocidos. El detalle de cuentas, roles y claves está en [Cuentas y seguridad](cuentas-y-seguridad.md), y el de permisos por tabla, en [Base de datos](base-de-datos.md#quién-puede-hacer-qué).

Última revisión: 24 de diciembre de 2026.

## Principios

1. **Decide la base, no la página.** Esconder un botón no es un permiso.
2. **Todo cerrado por defecto.** RLS en las 33 tablas públicas. Se abre solo lo necesario.
3. **Datos mínimos.** Correo, teléfono y apellido nunca son públicos. No se piden documentos ni domicilios.
4. **Mensajes privados.** La administración solo puede leer una conversación reportada, con un motivo escrito y registrado.
5. **Medidas con registro.** Cada acción de moderación guarda quién, cuándo y por qué.
6. **Lo que escribe una persona es texto.** Pasa por `texto()` antes de mostrarse, y la CSP bloquea los scripts dentro de la página.

## Autenticación

- La maneja Supabase Auth, con correo y contraseña. El proyecto no guarda ni registra contraseñas. Al aceptar una invitación, la contraseña pasa por la función `aceptar-invitacion` hacia Supabase Auth, y esa función no la escribe en ningún lado.
- Hay que confirmar el correo. Eso no prueba identidad ni residencia. Las cuentas creadas con una invitación no pasan por ese paso y figuran con el correo **sin confirmar**.
- No hay ingreso anónimo ni con otros servicios.
- Eliminar la cuenta exige haber escrito la contraseña hace menos de 5 minutos.

## Invitaciones

- Solo la administración las crea. El registro general sigue cerrado.
- El código es aleatorio, de 244 bits. La base guarda su huella, no el código: se ve una sola vez.
- Sirve para una cuenta y vence a los 7 días. Una nueva para el mismo emprendimiento anula la anterior.
- Se valida y se marca como usada en la misma operación en la que nace la cuenta. Si no vale, la cuenta no se crea.
- No da ningún rol. Como mucho, deja a la persona a cargo de un emprendimiento que no tenía responsable.
- Va después del `#` de la dirección, que no viaja al servidor de la página.
- **Quien tenga el enlace lo puede usar.** Hay que mandarlo solo a esa persona, y anularlo si se perdió.
- Una ficha preparada por la administración no se puede publicar hasta que su responsable la autorice. Lo impide la base.

## Claves y secretos

- En el repositorio va solo la clave publicable. La secreta y la `service_role` no van en ningún archivo.
- Las claves de servicios, como el futuro SMTP, se cargan en el panel del servicio. Nunca en el chat, en un commit ni en una captura.
- Una copia de la base tiene datos personales: no se sube.
- Si se filtra una clave secreta, primero se anula en Supabase y después se borra del archivo. Borrar el commit no alcanza.
- El repositorio tiene activados el escaneo de secretos y el bloqueo al subirlos.

En la auditoría no se encontraron secretos, ni en los archivos ni en la historia.

## Correcciones de la auditoría

Aplicadas el 24 de diciembre de 2026 con la migración `20261224000800_correcciones_de_seguridad`. Cada una tiene su caso en `supabase/pruebas/seguridad.sql`.

| Regla | Cómo quedó |
| --- | --- |
| Consultas a emprendimientos | Las recibe solo quien es responsable hoy. Al dejar de serlo pierde el acceso, y quien se suma ve las anteriores |
| Conflictos de interés | Nadie modera sus publicaciones, decide sobre su emprendimiento ni atiende reportes sobre lo suyo. La excepción es la única persona de la administración: puede, y queda registrado |
| Alcance de la moderación | Quien modera no toma medidas sobre publicaciones de la administración ni de otros moderadores |
| Identidad de quien reporta | Quien modera no ve los reportes sobre lo suyo |
| Grupos de interés | No muestran un punto de encuentro exacto. Se pasa por mensaje privado |
| Términos | Sin aceptar la versión vigente no se publica, no se responde y no se escribe |
| Solicitudes | No se acepta a una cuenta suspendida ni en algo vencido |
| Cambios y avisos | Hasta 40 ediciones por persona y por día. Un aviso igual a otro sin leer no se repite |
| Clasificados | Reactivar uno renueva su fecha solo si ya había vencido |
| Fotos de perfil | Hasta cinco archivos por persona |
| Comunicados | No muestran qué cuenta los publicó |
| Registro | Cerrado en Supabase y en la página |
| Direcciones web | No se admiten en las publicaciones, las novedades de una actividad ni los datos visibles del perfil. Sí en la ficha de un emprendimiento, que se revisa antes de publicarse, y en los mensajes privados. Migración `20261224001000_direcciones_web` |
| Páginas | La CSP permite conectarse solo a este proyecto de Supabase, y ahora también la tienen los términos y la privacidad |
| Consultas a la administración | La tabla está cerrada: cada persona ve solo las suyas y responde solo la administración. Migración `20261225000100_consultas` |
| Quitar a un participante | Quien publicó puede sacar a alguien ya aceptado. La persona recibe un aviso. Migración `20261224001100_navegacion` |
| Código de terceros | supabase-js y las tipografías se sirven desde el sitio. La CSP ya no permite ningún script de otro origen |

## Pendientes

- **Contraseñas filtradas.** La comprobación de Supabase está en los planes pagos.

Si aparece una falla sin corregir, **no se detalla acá**: el repositorio es público. Se documenta cuando está resuelta.

### Límites conocidos y documentados

- **Sesión compartida.** Cualquier página bajo `alangastoncaro13.github.io` podría leer la sesión de este sitio. No publicar otras ahí, o usar un dominio propio.
- **Mostrar el sitio dentro de otro.** GitHub Pages no permite enviar el encabezado que lo impide.
- **Fotos ocultas.** El depósito `publicaciones` es público: una foto de una publicación oculta se abre si se tiene la dirección exacta.
- **Avisos del asistente de Supabase.** Las funciones `SECURITY DEFINER` y las tablas con RLS y sin políticas son a propósito.
- **Sin copias de seguridad.** El plan gratuito no las hace. Ver [Guía de administración](administracion.md#mantenimiento).

## Antes de publicar un cambio

- [ ] La regla está en la base, no solo en la página.
- [ ] Las tablas nuevas tienen RLS y las funciones nuevas comprueban quién las llama.
- [ ] Hay un caso nuevo en `supabase/pruebas/seguridad.sql` y pasan todos.
- [ ] Los datos de personas se muestran con `texto()`.
- [ ] El service worker no guarda nada que dependa de quién mira.
- [ ] No hay claves ni datos personales en los archivos ni en los commits.
- [ ] Los avisos de seguridad de Supabase no suman nada inesperado.

## Encontraste un problema

No lo publiques en un issue: el repositorio es público. Avisale en privado a la administración. Se puede hacer desde la página Contacto. Falta definir un correo.
