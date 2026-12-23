# Cuentas, perfiles y seguridad

El sitio sigue en GitHub Pages. Supabase se ocupa de las cuentas, la base de datos y las fotos de perfil. Las contraseñas las guarda Supabase Auth: este proyecto nunca las ve ni las almacena.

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

Están en `supabase/migrations` y se aplican en orden, una sola vez. No se editan después de aplicarlas: un cambio va en un archivo nuevo.

1. `20261223000100_cuentas_y_perfiles.sql`: tablas, validaciones y alta automática del perfil.
2. `20261223000200_permisos_y_funciones.sql`: RLS, permisos por columna y funciones.
3. `20261223000300_fotos_de_perfil.sql`: depósito de fotos y sus políticas.

`supabase/pruebas/seguridad.sql` intenta lo que no debería poder hacerse y deshace todo al final. Conviene correrlo después de cada cambio.

## Políticas de seguridad

- **RLS en todas las tablas.** Cada política compara la fila con la cuenta de la sesión.
- **Permisos por columna.** Aunque se modifique la página, no hay forma de cambiar el rol, la fecha de incorporación, la verificación ni las aceptaciones.
- **Roles en el servidor.** `asignar_rol()` comprueba en la tabla que quien la usa sea de la administración, y siempre deja al menos una persona con ese rol. Lo que el navegador diga sobre roles se ignora.
- **Sin listados de vecinos.** `perfiles_visibles()` pide identificadores concretos, hasta 50, y aplica las preferencias de cada persona.
- **Credencial sin datos personales.** El apellido y el teléfono se quitan de la cuenta de Auth al registrarse, porque si no viajarían en cada credencial.
- **Página de cuenta.** Tiene una política de contenido (CSP) y carga supabase-js con versión fija y comprobación de integridad.
- **La interfaz no es seguridad.** `js/acceso.js` pide la cuenta para acompañar a la persona. Los módulos de demostración no guardan nada; al conectarlos, cada tabla necesita sus propias políticas.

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

Los permisos de moderación ya se pueden asignar y consultar con `tiene_permiso()`, pero todavía no hay pantallas ni reportes que los usen. Ser dueño de un emprendimiento no es un rol: va a ser una relación entre la cuenta y su ficha.

El primer rol de administración se asigna una sola vez en el editor SQL de Supabase, con la cuenta ya creada en el sitio:

```sql
update public.roles_usuario set rol = 'administrador'
where usuario_id = (select id from auth.users where email = 'TU-CORREO');
```

## Identificación

- **Cuenta registrada:** completó el registro.
- **Correo confirmado:** abrió el enlace. Solo prueba que recibe correos en esa dirección.
- **Vecino verificado:** `perfiles.residencia_verificada_en`. Hoy está vacío para todos y nadie lo puede completar desde la página. Cuando se decida un procedimiento, hará falta una función que lo complete y una tabla con quién verificó, cuándo y cómo.

## Eliminar una cuenta

La página pide la contraseña, borra la foto y llama a `eliminar_mi_cuenta()`, que solo actúa sobre la cuenta de la sesión y exige que la contraseña se haya escrito hace menos de 5 minutos. Todos los datos dependen de la cuenta y se borran en la misma operación. La confirmación aparece solo si el servidor la terminó. Al conectar los módulos hay que decidir qué pasa con las publicaciones de una cuenta eliminada.

## Configurar Supabase

1. Crear un proyecto en el plan gratuito, región São Paulo.
2. Aplicar las migraciones y correr `supabase/pruebas/seguridad.sql`.
3. En **Authentication > URL Configuration**:
   - Site URL: `https://alangastoncaro13.github.io/el-mollar-conecta/`
   - Redirect URLs: `https://alangastoncaro13.github.io/el-mollar-conecta/**`
4. En **Authentication > Sign In / Providers > Email**: dejar activado **Confirm email** y poner 8 como largo mínimo de contraseña.
5. Copiar la URL del proyecto y la publishable key en `js/config.js`.
6. Crear una cuenta en el sitio y darle el rol de administración.

### Correos

El correo incluido en Supabase es solo para pruebas: envía dos mensajes por hora y [únicamente a quienes integran la organización del proyecto](https://supabase.com/docs/guides/auth/auth-smtp). Para que se registren los vecinos hay que cargar un servicio de correo (SMTP) en **Authentication > Emails > SMTP Settings**. Después se cambia `REGISTRO_ABIERTO` a `true` en `js/config.js`.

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

Según la [página de precios](https://supabase.com/pricing) (diciembre de 2026): 50.000 usuarios activos por mes, 500 MB de base de datos y 1 GB de archivos. El proyecto se pausa después de una semana sin actividad y no incluye copias de seguridad automáticas. Si se pausa, el sitio se puede seguir mirando, pero no se puede ingresar hasta reactivarlo desde el panel.

### Ingreso con Google, más adelante

Está previsto en la base de datos: una cuenta sin los datos del registro se crea sin perfil y Mi perfil pide completarlos con `completar_registro()`. Falta crear las credenciales en Google, activarlo en Supabase y sumar el botón en `cuenta.html`.

## Conectar los módulos

Cada módulo se conecta reemplazando su `js/*-repositorio.js`. Las tablas se relacionan así:

| Módulo | Relación con la cuenta |
| --- | --- |
| Viajes | `viajes.autor_id` y `solicitudes.autor_id` → `perfiles.id` |
| Ayuda vecinal | `ayudas.autor_id` y `respuestas_ayuda.autor_id` → `perfiles.id` |
| Clasificados | Autor de la publicación, favoritos y consultas → `perfiles.id` |
| Actividades | `organizadores.usuario_id` y `participaciones.usuario_id` → `perfiles.id` |
| Emprendimientos | Una tabla de responsables: `emprendimiento_id` y `usuario_id` → `perfiles.id` |
| Reportes | `reportes.autor_id` → `perfiles.id`, y lectura con `tiene_permiso('ver_reportes')` |

Los nombres y fotos de los autores se piden siempre con `perfiles_visibles()`, para respetar sus preferencias. Para suspender cuentas falta una columna o tabla de suspensiones que revisen las políticas de cada módulo.

## Revisión previa de esta etapa

- Los cuatro módulos comparten `comunidad.js`, `componentes-directorio.js`, `directorio.css` y `viajes.css`. Un cambio ahí afecta a todos. Cuenta y perfil reutilizan esas mismas piezas.
- Cada módulo guarda sus ejemplos en `*-datos.js` y los usa solo a través de su `*-repositorio.js`, en memoria.
- La navegación entre vistas está repetida en las cuatro páginas. Se dejó igual para no arriesgar lo que funciona; conviene unificarla al conectar los módulos.
- Se corrigió una regla (`[hidden]`) que estaba solo en los estilos de Viajes y hacía falta en todo el sitio.
