# El Mollar Conecta

Plataforma digital comunitaria para los vecinos del barrio El Mollar, en Cerrillos, Salta, Argentina. Busca facilitar la colaboración entre vecinos, resolver necesidades cotidianas y dar visibilidad a los emprendimientos locales. Es gratuita y sin comisiones.

El nombre es provisional y el proyecto se desarrolla por etapas. Por ahora están la interfaz principal y el directorio de emprendimientos. El formulario para sumar un emprendimiento es solo la interfaz: todavía no envía ni guarda datos. Lo que todavía no funciona se muestra como "Pronto".

## Estructura

```
index.html                      Pantalla principal
emprendimientos.html            Directorio con buscador y filtros
emprendimiento.html             Ficha de un emprendimiento (?id=...)
publicar-emprendimiento.html    Formulario de solicitud (sin envío)
css/variables.css               Colores, tipografía y medidas globales
css/styles.css                  Base y distribución de la página
css/components.css              Tarjetas, botones, encabezado y navegación
css/directorio.css              Directorio, ficha y formulario
js/data.js                      Herramientas y menú (contenido editable)
js/emprendimientos.js           Categorías y emprendimientos (contenido editable)
js/directorio.js                Búsqueda y filtros sobre esos datos
js/icons.js                     Iconos de Lucide que usa el sitio
js/components.js                Componentes generales
js/componentes-directorio.js    Tarjetas, filtros y ficha del directorio
js/comun.js                     Encabezado, navegación y avisos de todas las páginas
js/main.js                      Arma la pantalla principal
js/pagina-*.js                  Arman las páginas del directorio
assets/logo.svg                 Logo provisional
assets/favicon.svg              Icono de la pestaña del navegador
```

## Agregar un emprendimiento o una categoría

Abrí `js/emprendimientos.js`, copiá un bloque de la lista y cambiá sus datos. Solo son obligatorios `id`, `nombre`, `categoria` y `resumen`: lo que falte no aparece en la ficha. Publicá únicamente datos autorizados por la persona responsable.

Las categorías están en el mismo archivo. Al sumar una, aparece sola en los filtros y en el formulario.

## Agregar una herramienta

Abrí `js/data.js`, copiá un bloque de la lista y cambiá sus datos. Con `enlace: null` aparece como "Pronto".

## Base de datos futura

Las páginas leen los emprendimientos a través de `js/directorio.js`. Para pasar a una base de datos se cambian esas funciones. También hará falta un servicio que reciba las solicitudes y las deje pendientes hasta que la administración las apruebe.

## Fotos

Guardá las fotos propias en `assets/fotos`. La de cada emprendimiento se indica en `portada`, en `js/emprendimientos.js`. Si no es una foto real del emprendimiento, agregá `portadaIlustrativa: true`. La de la portada se cambia en `index.html`.

La portada actual es ilustrativa y no muestra el barrio: es una [foto de thomas henke](https://unsplash.com/photos/-ZDjf8Dg1po), de uso gratuito según la [licencia de Unsplash](https://unsplash.com/license).

## Ver la página en tu computadora

Abrí `index.html` con cualquier navegador. No hace falta instalar nada.

## Publicación

El sitio se publica con GitHub Pages desde la rama `main`.

## Recursos externos

Tipografías [Inter](https://rsms.me/inter/) y [Source Serif 4](https://github.com/adobe-fonts/source-serif) desde Google Fonts (licencia OFL), foto de portada desde Unsplash e iconos de [Lucide](https://lucide.dev) (licencia ISC).
