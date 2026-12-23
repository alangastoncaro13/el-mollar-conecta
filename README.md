# El Mollar Conecta

Plataforma digital comunitaria para los vecinos del barrio El Mollar, en Cerrillos, Salta, Argentina. Busca facilitar la colaboración entre vecinos, resolver necesidades cotidianas y dar visibilidad a los emprendimientos locales. Es gratuita y sin comisiones.

El nombre es provisional y el proyecto se desarrolla por etapas. Por ahora están la interfaz principal, el directorio de emprendimientos y cuatro demostraciones: Viajes compartidos, Ayuda vecinal, Clasificados y Actividades y experiencias. Las cuentas y los perfiles usan Supabase. El formulario para sumar un emprendimiento es solo la interfaz: todavía no envía ni guarda datos. Lo que todavía no funciona se muestra como "Pronto".

## Estructura

```
index.html                      Pantalla principal
emprendimientos.html            Directorio con buscador y filtros
emprendimiento.html             Ficha de un emprendimiento (?id=...)
publicar-emprendimiento.html    Formulario de solicitud (sin envío)
viajes.html                     Viajes compartidos (demostración)
ayuda.html                      Ayuda vecinal (demostración)
clasificados.html               Clasificados (demostración)
actividades.html                Actividades y experiencias (demostración)
cuenta.html                     Ingreso, registro y recuperación de contraseña
perfil.html                     Mi perfil, panel personal, privacidad y seguridad
terminos.html                   Términos y condiciones
privacidad.html                 Política de privacidad
css/variables.css               Colores, tipografía y medidas globales
css/styles.css                  Base y distribución de la página
css/components.css              Tarjetas, botones, encabezado y navegación
css/directorio.css              Directorio, ficha y formulario
css/viajes.css                  Viajes compartidos y piezas que usa Ayuda vecinal
css/ayuda.css                   Ayuda vecinal
css/clasificados.css            Clasificados
css/actividades.css             Actividades y calendario
css/cuenta.css                  Cuenta, perfil y pedido de cuenta
js/config.js                    Conexión con Supabase (solo datos públicos)
js/sesion.js                    Si hay una sesión, para la interfaz
js/acceso.js                    Pide una cuenta en las acciones que la necesitan
js/cuenta-servicio.js           Único acceso a Supabase
js/cuenta-*.js                  Formularios y página de cuenta
js/perfil-*.js                  Componentes y página de Mi perfil
js/data.js                      Herramientas y menú (contenido editable)
js/emprendimientos.js           Categorías y emprendimientos (contenido editable)
js/directorio.js                Búsqueda y filtros sobre esos datos
js/icons.js                     Iconos de Lucide que usa el sitio
js/components.js                Componentes generales
js/componentes-directorio.js    Tarjetas, filtros y ficha del directorio
js/comun.js                     Encabezado, navegación y avisos de todas las páginas
js/main.js                      Arma la pantalla principal
js/pagina-*.js                  Arman las páginas del directorio
js/comunidad.js                 Lo que comparten los módulos de la comunidad
js/viajes-datos.js              Localidades, estados y viajes de ejemplo
js/viajes-logica.js             Reglas: estados, vencimiento, lugares y filtros
js/viajes-repositorio.js        Acceso a los datos (hoy, solo en memoria)
js/viajes-componentes.js        Tarjetas, estados, solicitudes y avisos
js/viajes-formularios.js        Formularios y su validación
js/viajes-pagina.js             Arma la página de viajes
js/ayuda-datos.js               Categorías, campos, estados y ejemplos de ayuda
js/ayuda-*.js                   Mismas partes que en los viajes
js/clasificados-datos.js        Categorías, tipos, límites y ejemplos de clasificados
js/clasificados-*.js            Mismas partes que en los viajes
js/actividades-datos.js         Categorías, modalidades, estados y ejemplos de actividades
js/actividades-*.js             Mismas partes que en los viajes
docs/viajes-base-de-datos.md    Qué hace falta para conectar los viajes
docs/ayuda-base-de-datos.md     Qué hace falta para conectar Ayuda vecinal
docs/clasificados-base-de-datos.md  Datos, imágenes y permisos de Clasificados
docs/actividades-base-de-datos.md   Qué hace falta para conectar Actividades
docs/cuentas-y-seguridad.md     Cuentas, permisos y configuración de Supabase
supabase/migrations/            Migraciones SQL, en orden
supabase/pruebas/seguridad.sql  Comprobación de los permisos
assets/logo.svg                 Logo provisional
assets/favicon.svg              Icono de la pestaña del navegador
```

## Comunidad y comercio

Las herramientas comunitarias son gratuitas, voluntarias y sin comisiones. Los emprendimientos venden por su cuenta y todos se publican con las mismas condiciones: el sitio los ordena alfabéticamente, sin prioridad para ninguno.

## Cuentas

Mirar el sitio es libre. Publicar, coordinar, contactar, reportar y guardar piden una cuenta. Las cuentas y contraseñas las administra Supabase Auth, y los permisos se controlan en la base de datos. Todo está en [docs/cuentas-y-seguridad.md](docs/cuentas-y-seguridad.md).

En `js/config.js` va solo la clave pública. La clave secreta y la `service_role` nunca se suben al repositorio.

## Agregar un emprendimiento o una categoría

Abrí `js/emprendimientos.js`, copiá un bloque de la lista y cambiá sus datos. Solo son obligatorios `id`, `nombre`, `categoria` y `resumen`: lo que falte no aparece en la ficha. Publicá únicamente datos autorizados por la persona responsable.

Las categorías están en el mismo archivo. Al sumar una, aparece sola en los filtros y en el formulario.

## Agregar una herramienta

Abrí `js/data.js`, copiá un bloque de la lista y cambiá sus datos. Con `enlace: null` aparece como "Pronto".

## Base de datos futura

Las páginas leen los emprendimientos a través de `js/directorio.js`. Para pasar a una base de datos se cambian esas funciones. También hará falta un servicio que reciba las solicitudes y las deje pendientes hasta que la administración las apruebe.

## Viajes compartidos

Es una demostración: los viajes son ejemplos inventados y lo que se prueba queda en la memoria de la pestaña hasta recargar. No se envía, no se guarda y nadie más lo ve. Para que funcione entre vecinos falta conectarlo a la base de datos: ver [docs/viajes-base-de-datos.md](docs/viajes-base-de-datos.md).

Las localidades y los ejemplos se cambian en `js/viajes-datos.js`.

## Ayuda vecinal

También es una demostración, con las mismas condiciones: ejemplos inventados y nada se envía ni se guarda. Es voluntaria y sin pagos. Los servicios comerciales van en el directorio. Ver [docs/ayuda-base-de-datos.md](docs/ayuda-base-de-datos.md).

Las categorías se cambian en `js/ayuda-datos.js`. Al sumar una, aparece sola en el filtro y en el formulario.

## Clasificados

Es una demostración, con las mismas condiciones: publicaciones de ejemplo y nada se envía ni se guarda. El sitio no cobra, no procesa pagos y no interviene en las operaciones. Ver [docs/clasificados-base-de-datos.md](docs/clasificados-base-de-datos.md).

Las categorías, los límites y los ejemplos se cambian en `js/clasificados-datos.js`. Los precios solo se comparan dentro de una misma moneda.

## Actividades y experiencias

Es una demostración, con las mismas condiciones: actividades de ejemplo y nada se envía ni se guarda. Las aranceladas y las de emprendimientos se muestran siempre como comerciales. El sitio no organiza actividades de otras personas, no procesa pagos y no cobra comisiones. Ver [docs/actividades-base-de-datos.md](docs/actividades-base-de-datos.md).

Las categorías y los ejemplos se cambian en `js/actividades-datos.js`.

## Fotos

Guardá las fotos propias en `assets/fotos`. La de cada emprendimiento se indica en `portada`, en `js/emprendimientos.js`. Si no es una foto real del emprendimiento, agregá `portadaIlustrativa: true`. La de la portada se cambia en `index.html`.

La portada actual es ilustrativa y no muestra el barrio: es una [foto de thomas henke](https://unsplash.com/photos/-ZDjf8Dg1po), de uso gratuito según la [licencia de Unsplash](https://unsplash.com/license).

La foto de Viajes compartidos también es ilustrativa: es de [Alfred Schrock](https://unsplash.com/photos/UiKWDzkMV_o), con la misma licencia. Se cambia en `viajes.html`.

Las de Actividades y las de los ejemplos de Clasificados también son ilustrativas y tienen la misma licencia. El autor de cada una figura en la página.

## Ver la página en tu computadora

Abrí `index.html` con cualquier navegador. No hace falta instalar nada.

## Publicación

El sitio se publica con GitHub Pages desde la rama `main`.

## Recursos externos

Tipografías [Inter](https://rsms.me/inter/) y [Source Serif 4](https://github.com/adobe-fonts/source-serif) desde Google Fonts (licencia OFL), fotos ilustrativas desde Unsplash e iconos de [Lucide](https://lucide.dev) (licencia ISC). Las páginas de cuenta cargan [supabase-js](https://github.com/supabase/supabase-js) (licencia MIT) desde jsDelivr, con versión fija y comprobación de integridad.
