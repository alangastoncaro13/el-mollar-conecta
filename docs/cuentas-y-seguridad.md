# Cuentas, perfiles y seguridad

El sitio sigue en GitHub Pages. Supabase se ocupa de las cuentas, la base de datos y las imágenes. Las contraseñas las guarda Supabase Auth: este proyecto no las almacena.

Este documento trata de las cuentas. Los principios y las correcciones están en [Seguridad](SECURITY.md). El resto de las tablas, con el diagrama y los permisos de cada módulo, está en [Base de datos](base-de-datos.md).

## Tablas

Todas usan el identificador de la cuenta (`auth.users.id`) y se borran junto con ella.

| Tabla | Qué guarda | Quién la lee | Quién la cambia |
| --- | --- | --- | --- |
| `perfiles` | Nombre visible, inicial, zona, presentación, foto, fecha de incorporación y verificación de residencia | Su dueño. Los demás, solo con `perfiles_visibles()` | Su dueño: nombre visible, zona, presentación y foto |
| `datos_privados` | Nombre, apellido, teléfono y declaración de mayoría de edad | Su dueño | Su dueño, salvo la declaración |
| `preferencias_privacidad` | Quién ve el detalle y qué se muestra | Su dueño | Su dueño |
| `roles_usuario` | Rol y permisos de moderación | Su dueño | La administración, con `asignar_rol()` |
| `documentos_legales` | Versiones de los términos y la política | Todos | Solo por migración |
| `aceptaciones` | Qué versión aceptó cada cuenta y cuándo | Su dueño | Nadie: las registra el servidor |

El correo no se copia: queda en `auth.users`. Las fotos están en el depósito privado `avatares`, en una carpeta por cuenta.

## Migraciones

La lista completa está en [Base de datos](base-de-datos.md#migraciones). `supabase/pruebas/seguridad.sql` intenta lo que no debería poder hacerse y deshace todo al final. Conviene correrlo después de cada cambio, en una copia local.

## Políticas de seguridad

- **RLS en todas las tablas.** Cada política compara la fila con la cuenta de la sesión.
- **Permisos por columna.** Aunque se modifique la página, no hay forma de cambiar el rol, la fecha de incorporación, la verificación ni las aceptaciones.
- **Roles en el servidor.** `asignar_rol()` comprueba en la tabla que quien la usa sea de la administración, y siempre deja al menos una persona con ese rol. Lo que el navegador diga sobre roles se ignora.
- **Sin listados de vecinos.** `perfiles_visibles()` pide identificadores concretos, hasta 50, y aplica las preferencias de cada persona.
- **Credencial sin datos personales.** El apellido y el teléfono se quitan de la cuenta de Auth al registrarse, porque si no viajarían en cada credencial.
- **Páginas.** Todas tienen una política de contenido (CSP), que permite conectarse solo a este proyecto de Supabase. supabase-js se carga con versión fija y comprobación de integridad. Lo que escriben las personas se muestra siempre como texto.
- **La interfaz no es seguridad.** `js/acceso.js` pide la cuenta para acompañar a la persona, pero cada función de la base vuelve a comprobar quién la usa, con qué permiso y dentro de qué límites.
- **Cuentas suspendidas.** Pueden entrar, mirar y ver el motivo. No pueden publicar, responder, escribir ni cambiar su perfil, y lo que publicaron deja de mostrarse. Una suspensión con fecha termina sola.

### Claves

| Clave | Dónde va |
| --- | --- |
| Publishable (`sb_publishable_…`) | `js/config.js`. Es pública |
| Secret (`sb_secret_…`) y `service_role` | En ningún archivo del repositorio ni en la página |

### Una advertencia sobre la dirección del sitio

La sesión se guarda en el navegador para toda la dirección `alangastoncaro13.github.io`. Cualquier otra página publicada con esa misma cuenta de GitHub podría leerla. Antes de publicar ahí las páginas de los emprendimientos conviene usar otra cuenta u organización, o un dominio propio para El Mollar Conecta.

## Roles

| Rol | Qué puede |
| --- | --- |
| `usuario` | Usar las herramientas y administrar lo propio |
| `moderador` | Lo anterior y los permisos asignados: `ver_reportes`, `ocultar_publicaciones`, `suspender_cuentas`, `revisar_emprendimientos` |
| `administrador` | Todo lo anterior y asignar roles |

Los roles se cambian en el panel, en Usuarios, y cada cambio queda en el registro. Ver la [Guía de administración](administracion.md). Ser responsable de un emprendimiento no es un rol: es una relación entre la cuenta y su ficha.

El primer rol de administración se asigna una sola vez en el editor SQL de Supabase, con la cuenta ya creada en el sitio:

```sql
update public.roles_usuario set rol = 'administrador'
where usuario_id = (select id from auth.users where email = 'TU-CORREO');
```

## Identificación

- **Cuenta registrada:** completó el registro.
- **Correo confirmado:** abrió el enlace. Solo prueba que recibe correos en esa dirección. Quien se sumó con una invitación no abrió ninguno, así que figura **sin confirmar**.
- **Vecino verificado:** `perfiles.residencia_verificada_en`. Solo la administración lo completa, desde el panel y explicando cómo lo comprobó. Queda registrado quién lo hizo y cuándo.

## Eliminar una cuenta

La página pide la contraseña, borra las imágenes y llama a `eliminar_mi_cuenta()`, que solo actúa sobre la cuenta de la sesión y exige que la contraseña se haya escrito hace menos de 5 minutos. La confirmación aparece solo si el servidor la terminó.

- Se borran su perfil, sus publicaciones, sus solicitudes y los mensajes que escribió.
- Se avisa a quienes tenían algo acordado con esa persona.
- La otra parte de una conversación conserva lo que escribió.
- Un emprendimiento que se queda sin responsable sale del directorio.
- Los reportes y el registro de moderación se conservan, sin el vínculo con la cuenta.
- La única persona de la administración no puede eliminar su cuenta sin asignar antes ese rol a otra.

## Configurar Supabase

1. Crear un proyecto en el plan gratuito, región São Paulo.
2. Aplicar las migraciones y correr `supabase/pruebas/seguridad.sql`.
3. En **Authentication > URL Configuration**:
   - Site URL: `https://alangastoncaro13.github.io/el-mollar-conecta/`
   - Redirect URLs: `https://alangastoncaro13.github.io/el-mollar-conecta/**`
4. En **Authentication > Sign In / Providers > Email**: dejar activado **Confirm email** y poner 8 como largo mínimo de contraseña.
5. Copiar la URL del proyecto y la publishable key en `js/config.js`.
6. Crear una cuenta en el sitio y darle el rol de administración.
7. Publicar la función de las invitaciones, sin verificación de sesión porque la autoriza el código: `supabase functions deploy aceptar-invitacion --no-verify-jwt`. Las claves las pone Supabase.

### Correos

El correo incluido en Supabase es solo para pruebas: envía dos mensajes por hora y [únicamente a quienes integran la organización del proyecto](https://supabase.com/docs/guides/auth/auth-smtp). Para que se registren los vecinos hay que cargar un servicio de correo (SMTP) en **Authentication > Emails > SMTP Settings**. Los demás pasos para abrir el registro, que hoy está cerrado, están en la [Guía de administración](administracion.md#abrir-el-registro-a-los-vecinos).

Mientras no haya uno, quien olvide su contraseña no la puede recuperar. Las invitaciones no lo necesitan: van por WhatsApp.

Dos opciones sin costo, consultadas el 24 de diciembre de 2026. No hay ninguna contratada:

| Opción | A favor | En contra |
| --- | --- | --- |
| Una cuenta de Gmail nueva, solo para el proyecto | No hace falta un dominio, y sirve como correo de contacto. Permite [hasta 500 correos por día](https://support.google.com/mail/answer/22839) | Pide verificación en dos pasos y una [contraseña de aplicación](https://support.google.com/mail/answer/185833), que se pierde si se cambia la de la cuenta |
| Un servicio como Brevo | Está hecho para esto y muestra qué correos llegaron | Sin un dominio propio [reemplaza la dirección de quien envía](https://help.brevo.com/hc/en-us/articles/14925263522578-Comply-with-Gmail-Yahoo-and-Microsoft-s-requirements-for-email-senders), y puede caer en spam |

Para empezar conviene la primera. Con un dominio propio, la segunda.

Textos en español para las plantillas, si el panel permite editarlas:

- **Confirm sign up.** Asunto: `Confirmá tu correo en El Mollar Conecta`
  ```html
  <h2>Te damos la bienvenida</h2>
  <p>Tocá el enlace para confirmar tu correo y activar tu cuenta.</p>
  <p><a href="{{ .ConfirmationURL }}">Confirmar mi correo</a></p>
  <p>Si no creaste esta cuenta, ignorá este mensaje.</p>
  ```
- **Reset password.** Asunto: `Elegí una contraseña nueva`
  ```html
  <h2>Contraseña nueva</h2>
  <p><a href="{{ .ConfirmationURL }}">Elegir mi contraseña nueva</a></p>
  <p>Si no lo pediste, ignorá este mensaje: tu contraseña no cambia.</p>
  ```

### Plan gratuito

Los límites y los costos posibles están en [Costos y límites](costos.md).

### Ingreso con Google, más adelante

Está previsto en la base de datos: una cuenta sin los datos del registro se crea sin perfil y Mi perfil pide completarlos con `completar_registro()`. Falta crear las credenciales en Google, activarlo en Supabase y sumar el botón en `cuenta.html`.
