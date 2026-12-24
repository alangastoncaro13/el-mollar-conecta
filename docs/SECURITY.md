# Seguridad

Reglas vigentes y riesgos abiertos. El detalle de cuentas, roles y claves está en [Cuentas y seguridad](cuentas-y-seguridad.md), y el de permisos por tabla, en [Base de datos](base-de-datos.md#quién-puede-hacer-qué).

Última revisión: 24 de diciembre de 2026.

## Principios

1. **Decide la base, no la página.** Esconder un botón no es un permiso.
2. **Todo cerrado por defecto.** RLS en las 32 tablas públicas. Se abre solo lo necesario.
3. **Datos mínimos.** Correo, teléfono y apellido nunca son públicos. No se piden documentos ni domicilios.
4. **Mensajes privados.** La administración solo puede leer una conversación reportada, con un motivo escrito y registrado.
5. **Medidas con registro.** Cada acción de moderación guarda quién, cuándo y por qué.
6. **Lo que escribe una persona es texto.** Pasa por `texto()` antes de mostrarse, y la CSP bloquea los scripts dentro de la página.

## Autenticación

- La maneja Supabase Auth, con correo y contraseña. El proyecto nunca ve las contraseñas.
- Hay que confirmar el correo. Eso no prueba identidad ni residencia.
- No hay ingreso anónimo ni con otros servicios.
- Eliminar la cuenta exige haber escrito la contraseña hace menos de 5 minutos.

## Claves y secretos

- En el repositorio va solo la clave publicable. La secreta y la `service_role` no van en ningún archivo.
- Las claves de servicios, como el futuro SMTP, se cargan en el panel del servicio. Nunca en el chat, en un commit ni en una captura.
- Una copia de la base tiene datos personales: no se sube.
- Si se filtra una clave secreta, primero se anula en Supabase y después se borra del archivo. Borrar el commit no alcanza.
- El repositorio tiene activados el escaneo de secretos y el bloqueo al subirlos.

En la auditoría no se encontraron secretos, ni en los archivos ni en la historia.

## Riesgos abiertos

El detalle de las fallas sin corregir **no se publica acá**, porque el repositorio es público. Está en el informe privado de la auditoría, que tiene la persona responsable. Cada una se documenta en este archivo cuando está corregida.

La auditoría encontró fallas en permisos, moderación, límites de uso y privacidad. **Tienen que corregirse antes de sumar vecinos.**

### Límites conocidos y documentados

- **Sesión compartida.** Cualquier página bajo `alangastoncaro13.github.io` podría leer la sesión de este sitio. No publicar otras ahí, o usar un dominio propio.
- **Fotos ocultas.** El depósito `publicaciones` es público: una foto de una publicación oculta se abre si se tiene la dirección exacta.
- **Avisos del asistente de Supabase.** Las funciones `SECURITY DEFINER` y las tablas con RLS y sin políticas son a propósito.
- **Sin copias de seguridad.** El plan gratuito no las hace. Ver [Guía de administración](administracion.md#mantenimiento).

## Antes de publicar un cambio

- [ ] La regla está en la base, no solo en la página.
- [ ] Las tablas nuevas tienen RLS y las funciones nuevas comprueban quién las llama.
- [ ] Hay un caso nuevo en `supabase/pruebas/seguridad.sql` y pasan todos.
- [ ] Los datos de personas se muestran con `texto()`.
- [ ] No hay claves ni datos personales en los archivos ni en los commits.
- [ ] Los avisos de seguridad de Supabase no suman nada inesperado.

## Encontraste un problema

No lo publiques en un issue: el repositorio es público. Avisale en privado a la administración. Falta definir un correo de contacto.
